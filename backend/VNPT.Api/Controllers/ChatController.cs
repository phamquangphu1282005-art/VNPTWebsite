using System.ComponentModel.DataAnnotations;
using System.Security.Claims;
using System.Security.Cryptography;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VNPT.Api.Hubs;
using VNPT.Api.Models.Chats;
using VNPT.Api.Services;
using VNPT.Domain.Entities.Chats;
using VNPT.Domain.Entities.Identity;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/chat")]
public sealed class ChatController : ControllerBase
{
    private const int MaxMessageLength = 4000;

    private readonly ApplicationDbContext _context;
    private readonly IHubContext<ChatHub> _hub;
    private readonly IChatAiService _chatAiService;

    public ChatController(
        ApplicationDbContext context,
        IHubContext<ChatHub> hub,
        IChatAiService chatAiService)
    {
        _context = context;
        _hub = hub;
        _chatAiService = chatAiService;
    }

    // Khách tạo hội thoại mới.
    // POST: api/chat/conversations
    [AllowAnonymous]
    [HttpPost("conversations")]
    public async Task<IActionResult> CreateConversation()
    {
        var visitorToken = Convert.ToBase64String(
                RandomNumberGenerator.GetBytes(32))
            .TrimEnd('=')
            .Replace('+', '-')
            .Replace('/', '_');

        var now = DateTime.UtcNow;

        var conversation = new ChatConversation
        {
            ConversationId = Guid.NewGuid(),
            VisitorTokenHash = ChatHub.HashVisitorToken(visitorToken),
            Status = "Bot",
            CreatedAt = now,
            LastMessageAt = now
        };

        _context.ChatConversations.Add(conversation);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            conversationId = conversation.ConversationId,
            visitorToken,
            status = conversation.Status,
            createdAt = conversation.CreatedAt
        });
    }

    // Khách tải lịch sử tin nhắn.
    // GET: api/chat/conversations/{id}/messages
    // Header: X-Chat-Token
    [AllowAnonymous]
    [HttpGet("conversations/{id:guid}/messages")]
    public async Task<IActionResult> GetVisitorMessages(Guid id)
    {
        var conversation = await GetVisitorConversationAsync(id);

        if (conversation == null)
        {
            return Unauthorized(new
            {
                success = false,
                message = "Phiên trò chuyện không hợp lệ hoặc đã kết thúc."
            });
        }

        var messages = await _context.ChatMessages
            .AsNoTracking()
            .Where(x => x.ConversationId == id)
            .OrderBy(x => x.SentAt)
            .Select(x => new
            {
                x.ChatMessageId,
                x.SenderType,
                x.Content,
                x.SentAt
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            conversationId = id,
            status = conversation.Status,
            messages
        });
    }

    // Khách gửi tin nhắn.
    // POST: api/chat/conversations/{id}/messages
    // Header: X-Chat-Token
    [AllowAnonymous]
    [HttpPost("conversations/{id:guid}/messages")]
    public async Task<IActionResult> SendVisitorMessage(
    Guid id,
    [FromBody] SendChatMessageRequest request)
    {
        var conversation = await GetVisitorConversationAsync(id);

        if (conversation == null)
        {
            return Unauthorized(new
            {
                success = false,
                message = "Phiên trò chuyện không hợp lệ hoặc đã kết thúc."
            });
        }

        var content = request.Content?.Trim();

        if (string.IsNullOrWhiteSpace(content))
        {
            return BadRequest(new
            {
                success = false,
                message = "Vui lòng nhập nội dung tin nhắn."
            });
        }

        if (content.Length > MaxMessageLength)
        {
            return BadRequest(new
            {
                success = false,
                message = $"Tin nhắn không được vượt quá {MaxMessageLength} ký tự."
            });
        }

        var now = DateTime.UtcNow;

        var message = new ChatMessage
        {
            ConversationId = id,
            SenderType = "Visitor",
            Content = content,
            SentAt = now,
            IsRead = false
        };

        _context.ChatMessages.Add(message);

        conversation.LastMessageAt = now;

        await _context.SaveChangesAsync();

        var messageData = new
        {
            chatMessageId = message.ChatMessageId,
            conversationId = id,
            senderType = message.SenderType,
            senderName = "Khách hàng",
            content = message.Content,
            sentAt = message.SentAt
        };

        // Gửi tin nhắn khách đến giao diện khách và nhân viên.
        await _hub.Clients
            .Group(ChatHub.GetConversationGroup(id))
            .SendAsync("MessageReceived", messageData);

        await _hub.Clients
            .Group("chat:staff")
            .SendAsync("ConversationUpdated", new
            {
                conversationId = id,
                lastMessage = content,
                lastMessageAt = now,
                status = conversation.Status
            });

        // Chỉ AI trả lời khi hội thoại vẫn ở trạng thái Bot.
        if (conversation.Status == "Bot")
        {
            // Gọi AI. Dịch vụ AI tự xử lý lỗi và trả về kết quả chuyển nhân viên
            // nếu API không khả dụng hoặc không đủ dữ liệu.
            var aiResult = await _chatAiService.GetReplyAsync(id);

            // Kiểm tra lại trạng thái để tránh AI trả lời sau khi nhân viên
            // đã tiếp nhận hoặc hội thoại đã đóng.
            await _context.Entry(conversation).ReloadAsync();

            if (conversation.Status == "Bot")
            {
                var aiReply = string.IsNullOrWhiteSpace(aiResult.Reply)
                    ? "Mình chưa có đủ thông tin để hỗ trợ. Mình sẽ chuyển bạn đến nhân viên VNPT nhé."
                    : aiResult.Reply.Trim();

                if (aiReply.Length > MaxMessageLength)
                    aiReply = aiReply[..MaxMessageLength];

                var aiMessageTime = DateTime.UtcNow;

                var aiMessage = new ChatMessage
                {
                    ConversationId = id,
                    SenderType = "Bot",
                    Content = aiReply,
                    SentAt = aiMessageTime,
                    IsRead = false
                };


                _context.ChatMessages.Add(aiMessage);

                // Cập nhật giai đoạn tư vấn dựa trên kết quả AI.
                var intent = aiResult.Intent?.Trim() ?? "Other";

                if (aiResult.ShouldHandoff)
                {
                    conversation.ConsultationStage = "Handoff";
                }
                else
                {
                    switch (intent)
                    {
                        case "PhoneProvided":
                            conversation.PhoneProvidedAt ??= aiMessageTime;
                            conversation.ConsultationStage = "UnderstandingNeed";
                            break;

                        case "AwaitingPhone":
                            conversation.ConsultationStage = "AwaitingPhone";
                            break;

                        case "Recommend":
                            // Chỉ tính lượt đề xuất khi AI trả về mã gói hợp lệ.
                            if (aiResult.RecommendedPackageCodes?.Count > 0)
                            {
                                conversation.RecommendationCount = Math.Min(
                                    2,
                                    conversation.RecommendationCount + 1
                                );

                                conversation.LastRecommendedAt = aiMessageTime;

                                conversation.ConsultationStage =
                                    conversation.RecommendationCount == 1
                                        ? "Recommended"
                                        : "Adjusting";
                            }
                            break;

                        case "Dissatisfied":
                        case "AskPreference":
                            conversation.ConsultationStage = "Adjusting";
                            break;

                        case "Accepted":
                            conversation.ConsultationStage = "Accepted";
                            break;

                        case "Handoff":
                            conversation.ConsultationStage = "Handoff";
                            break;
                    }
                }

                // AI trả lời được: giữ Bot.
                // AI cần nhân viên: chuyển Waiting.
                conversation.Status = aiResult.ShouldHandoff
                    ? "Waiting"
                    : "Bot";

                conversation.LastMessageAt = aiMessageTime;


                await _context.SaveChangesAsync();

                var aiMessageData = new
                {
                    chatMessageId = aiMessage.ChatMessageId,
                    conversationId = id,
                    senderType = "Bot",
                    senderName = "Trợ lý VNPT",
                    content = aiMessage.Content,
                    sentAt = aiMessage.SentAt
                };

                // Gửi phản hồi AI đến khách.
                await _hub.Clients
                    .Group(ChatHub.GetConversationGroup(id))
                    .SendAsync("MessageReceived", aiMessageData);

                // Cập nhật danh sách hội thoại nhân viên.
                await _hub.Clients
                    .Group("chat:staff")
                    .SendAsync("ConversationUpdated", new
                    {
                        conversationId = id,
                        lastMessage = aiMessage.Content,
                        lastMessageAt = aiMessageTime,
                        status = conversation.Status
                    });
            }
        }

        return Ok(new
        {
            success = true,
            message = messageData
        });
    }

    // Nhân viên xem danh sách hội thoại.
    // Khach tao/cap nhat ho so tu van.
    // POST: api/chat/conversations/{id}/lead
    // Header: X-Chat-Token
    [AllowAnonymous]
    [HttpPost("conversations/{id:guid}/lead")]
    public async Task<IActionResult> SaveVisitorLead(
        Guid id,
        [FromBody] SaveChatLeadRequest request)
    {
        var conversation = await GetVisitorConversationAsync(id);

        if (conversation == null)
        {
            return Unauthorized(new
            {
                success = false,
                message = "Phien tro chuyen khong hop le hoac da ket thuc."
            });
        }

        var allowedContactMethods = new[]
        {
            "Phone", "Zalo", "Messenger", "LiveChat", "Email"
        };

        if (!string.IsNullOrWhiteSpace(request.ContactMethod) &&
            !allowedContactMethods.Contains(
                request.ContactMethod,
                StringComparer.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                success = false,
                message = "Phuong thuc lien he khong hop le."
            });
        }

        var serviceId = request.ServiceId;
        string? serviceName = null;

        int? packageId = request.SelectedPackageId;
        string? packageName = null;
        decimal? packagePrice = null;

        // Neu khach chon goi cuoc, backend tu xac minh
        // va lay ten/gia tu database.
        if (packageId.HasValue)
        {
            var package = await _context
                .Set<VNPT.Domain.Entities.Services.ServicePackage>()
                .Include(x => x.Service)
                .FirstOrDefaultAsync(x =>
                    x.ServicePackageId == packageId.Value &&
                    x.IsActive &&
                    x.Service.IsActive);

            if (package == null)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Goi cuoc khong ton tai hoac da ngung kinh doanh."
                });
            }

            if (serviceId.HasValue &&
                serviceId.Value != package.ServiceId)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Goi cuoc khong thuoc dich vu da chon."
                });
            }

            serviceId = package.ServiceId;
            serviceName = package.Service.ServiceName;
            packageName = package.PackageName;
            packagePrice = package.Price;
        }
        else if (serviceId.HasValue)
        {
            var service = await _context
                .Set<VNPT.Domain.Entities.Services.Service>()
                .FirstOrDefaultAsync(x =>
                    x.ServiceId == serviceId.Value &&
                    x.IsActive);

            if (service == null)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Dich vu khong ton tai hoac da ngung kinh doanh."
                });
            }

            serviceName = service.ServiceName;
        }

        var lead = await _context.ChatLeads
            .FirstOrDefaultAsync(x => x.ConversationId == id);

        var now = DateTime.UtcNow;

        if (lead == null)
        {
            lead = new ChatLead
            {
                ConversationId = id,
                LeadStatus = "New",
                Source = "Chatbot",
                CreatedAt = now
            };

            _context.ChatLeads.Add(lead);
        }

        // Cap nhat thong tin khach cung cap.
        // Khong de request tu trinh duyet sua LeadStatus.
        if (request.FullName != null)
            lead.FullName = request.FullName.Trim();

        if (request.PhoneNumber != null)
            lead.PhoneNumber = request.PhoneNumber.Trim();

        if (serviceId.HasValue)
        {
            lead.ServiceId = serviceId;
            lead.ServiceNameSnapshot = serviceName;
        }

        if (packageId.HasValue)
        {
            lead.SelectedPackageId = packageId;
            lead.SelectedPackageNameSnapshot = packageName;
            lead.SelectedPackagePriceSnapshot = packagePrice;
        }

        if (request.UsagePurpose != null)
            lead.UsagePurpose = request.UsagePurpose.Trim();

        if (request.BudgetRange != null)
            lead.BudgetRange = request.BudgetRange.Trim();

        if (request.InstallationAddress != null)
            lead.InstallationAddress = request.InstallationAddress.Trim();

        if (request.PreferredInstallationTime != null)
            lead.PreferredInstallationTime =
                request.PreferredInstallationTime.Trim();

        if (request.Preferences != null)
            lead.Preferences = request.Preferences.Trim();

        if (request.CustomerNote != null)
            lead.CustomerNote = request.CustomerNote.Trim();

        if (request.ContactMethod != null)
            lead.ContactMethod = request.ContactMethod.Trim();

        if (request.ChatbotSummary != null)
            lead.ChatbotSummary = request.ChatbotSummary.Trim();

        lead.UpdatedAt = now;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Da luu thong tin tu van.",
            data = new
            {
                lead.ChatLeadId,
                lead.ConversationId,
                lead.FullName,
                lead.PhoneNumber,
                lead.ServiceId,
                lead.ServiceNameSnapshot,
                lead.SelectedPackageId,
                lead.SelectedPackageNameSnapshot,
                lead.SelectedPackagePriceSnapshot,
                lead.UsagePurpose,
                lead.BudgetRange,
                lead.InstallationAddress,
                lead.PreferredInstallationTime,
                lead.Preferences,
                lead.CustomerNote,
                lead.ContactMethod,
                lead.LeadStatus,
                lead.Source,
                lead.CreatedAt,
                lead.UpdatedAt
            }
        });
    }
    // GET: api/chat/staff/conversations
    // Nhân viên tự nhận hội thoại đang chờ lâu nhất.
    // POST: api/chat/staff/conversations/claim-next
    [HttpPost("staff/conversations/claim-next")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> ClaimNextConversation()
    {
        var staffIdText = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(staffIdText, out var staffId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Không xác định được tài khoản nhân viên."
            });
        }

        var staffIsActive = await _context.StaffAccounts
            .AsNoTracking()
            .AnyAsync(x =>
                x.StaffAccountId == staffId &&
                x.IsActive &&
                x.Role.IsActive &&
                (x.Role.RoleCode == "ADMIN" ||
                 x.Role.RoleCode == "MANAGER" ||
                 x.Role.RoleCode == "EMPLOYEE") &&
                !x.MustChangePassword);

        if (!staffIsActive)
        {
            return Unauthorized(new
            {
                success = false,
                message = "Tài khoản không hợp lệ hoặc không được phép sử dụng Live Chat."
            });
        }

        // Thử tối đa 10 lần nếu nhân viên khác vừa nhận mất hội thoại.
        for (var attempt = 0; attempt < 10; attempt++)
        {
            var nextConversationId = await _context.ChatConversations
                .AsNoTracking()
                .Where(x =>
                    x.Status == "Waiting" &&
                    x.AssignedStaffAccountId == null)
                .OrderBy(x => x.LastMessageAt)
                .ThenBy(x => x.CreatedAt)
                .Select(x => x.ConversationId)
                .FirstOrDefaultAsync();

            if (nextConversationId == Guid.Empty)
            {
                return Ok(new
                {
                    success = true,
                    data = (object?)null,
                    message = "Hiện không còn khách nào đang chờ nhận."
                });
            }

            var now = DateTime.UtcNow;

            // UPDATE có điều kiện được thực hiện nguyên tử tại SQL Server.
            // Nếu nhân viên khác nhận trước, số dòng cập nhật sẽ bằng 0.
            var affectedRows = await _context.ChatConversations
                .Where(x =>
                    x.ConversationId == nextConversationId &&
                    x.Status == "Waiting" &&
                    x.AssignedStaffAccountId == null)
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(
                        x => x.AssignedStaffAccountId,
                        (int?)staffId)
                    .SetProperty(
                        x => x.Status,
                        "Active"));

            if (affectedRows == 0)
            {
                continue;
            }

            var conversation = await _context.ChatConversations
                .AsNoTracking()
                .Where(x => x.ConversationId == nextConversationId)
                .Select(x => new
                {
                    x.ConversationId,
                    x.Status,
                    x.CreatedAt,
                    x.LastMessageAt,
                    x.AssignedStaffAccountId,
                    AssignedStaffName = _context.StaffAccounts
                        .Where(s => s.StaffAccountId == staffId)
                        .Select(s => s.FullName)
                        .FirstOrDefault()
                })
                .FirstAsync();

            await _hub.Clients
                .Group("chat:staff")
                .SendAsync("ConversationUpdated", new
                {
                    conversation.ConversationId,
                    conversation.Status,
                    conversation.AssignedStaffAccountId,
                    conversation.AssignedStaffName,
                    conversation.LastMessageAt
                });

            return Ok(new
            {
                success = true,
                data = conversation,
                message = "Đã nhận khách hàng thành công."
            });
        }

        return Conflict(new
        {
            success = false,
            message = "Có nhân viên khác vừa nhận các khách đang chờ. Vui lòng thử lại."
        });
    }

    // Nhân viên bàn giao hội thoại về hàng đợi.
    // POST: api/chat/staff/conversations/{id}/release
    [HttpPost("staff/conversations/{id:guid}/release")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> ReleaseConversation(Guid id)
    {
        var staffIdText = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        var role = User.FindFirst(ClaimTypes.Role)?.Value;

        if (!int.TryParse(staffIdText, out var staffId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Không xác định được tài khoản nhân viên."
            });
        }

        var isCoordinator =
            role is "ADMIN" or "MANAGER";

        var conversation = await _context.ChatConversations
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.ConversationId == id);

        if (conversation == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy hội thoại."
            });
        }

        if (conversation.Status == "Closed")
        {
            return BadRequest(new
            {
                success = false,
                message = "Không thể bàn giao hội thoại đã kết thúc."
            });
        }

        if (!conversation.AssignedStaffAccountId.HasValue)
        {
            return BadRequest(new
            {
                success = false,
                message = "Hội thoại hiện chưa có nhân viên phụ trách."
            });
        }

        if (!isCoordinator &&
            conversation.AssignedStaffAccountId.Value != staffId)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                success = false,
                message = "Bạn không phải nhân viên phụ trách hội thoại này."
            });
        }

        var now = DateTime.UtcNow;

        // Chỉ gỡ đúng người đang phụ trách; tránh ghi đè thay đổi đồng thời.
        var releaseQuery = _context.ChatConversations
            .Where(x =>
                x.ConversationId == id &&
                x.Status != "Closed");

        releaseQuery = isCoordinator
            ? releaseQuery.Where(x =>
                x.AssignedStaffAccountId != null)
            : releaseQuery.Where(x =>
                x.AssignedStaffAccountId == staffId);

        var affectedRows = await releaseQuery
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(
                    x => x.AssignedStaffAccountId,
                    (int?)null)
                .SetProperty(
                    x => x.Status,
                    "Waiting")
                .SetProperty(
                    x => x.LastMessageAt,
                    now));

        if (affectedRows == 0)
        {
            return Conflict(new
            {
                success = false,
                message = "Hội thoại vừa được nhân viên khác thay đổi. Vui lòng tải lại danh sách."
            });
        }

        var systemMessage = new ChatMessage
        {
            ConversationId = id,
            SenderType = "System",
            Content = "Hội thoại đã được bàn giao về hàng đợi hỗ trợ.",
            SentAt = now,
            IsRead = false
        };

        _context.ChatMessages.Add(systemMessage);
        await _context.SaveChangesAsync();

        var result = new
        {
            conversationId = id,
            status = "Waiting",
            assignedStaffAccountId = (int?)null,
            assignedStaffName = (string?)null,
            lastMessage = systemMessage.Content,
            lastMessageAt = now
        };

        await _hub.Clients
            .Group(ChatHub.GetConversationGroup(id))
            .SendAsync("MessageReceived", new
            {
                chatMessageId = systemMessage.ChatMessageId,
                conversationId = id,
                senderType = systemMessage.SenderType,
                senderName = "Hệ thống",
                staffAccountId = (int?)null,
                content = systemMessage.Content,
                sentAt = now
            });

        await _hub.Clients
            .Group("chat:staff")
            .SendAsync("ConversationUpdated", result);

        return Ok(new
        {
            success = true,
            data = result,
            message = "Đã bàn giao hội thoại về hàng đợi."
        });
    }

    [HttpGet("staff/conversations")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> GetStaffConversations(
        [FromQuery] string? status,
        [FromQuery] string? keyword,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 5, 100);

        var staffIdText = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        int? currentStaffId = int.TryParse(
            staffIdText,
            out var parsedStaffId)
                ? parsedStaffId
                : null;

        var query = _context.ChatConversations
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalizedStatus = status.Trim();

            if (normalizedStatus is not ("Bot" or "Waiting" or "Active" or "Closed"))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Trạng thái hội thoại không hợp lệ."
                });
            }

            query = query.Where(x => x.Status == normalizedStatus);
        }

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.ConversationId.ToString().Contains(term));
        }

        var totalCount = await query.CountAsync();

        var items = await query
    .OrderBy(x =>
        x.Status == "Waiting" ? 0 :
        x.Status == "Active" ? 1 :
        x.Status == "Bot" ? 2 : 3)
    .ThenBy(x =>
        x.Status == "Waiting"
            ? x.LastMessageAt
            : DateTime.MaxValue)
    .ThenByDescending(x =>
        x.Status == "Waiting"
            ? x.CreatedAt
            : x.LastMessageAt)
    .Skip((page - 1) * pageSize)
    .Take(pageSize)
    .Select(x => new
    {
        x.ConversationId,
        x.Status,
        x.CreatedAt,
        x.LastMessageAt,
        x.ClosedAt,
        x.AssignedStaffAccountId,

        AssignedStaffName = _context.StaffAccounts
            .Where(s =>
                s.StaffAccountId == x.AssignedStaffAccountId)
            .Select(s => s.FullName)
            .FirstOrDefault(),



        IsAssignedToMe =
    currentStaffId.HasValue &&
    x.AssignedStaffAccountId == currentStaffId.Value,

        LastMessage = _context.ChatMessages
            .Where(m => m.ConversationId == x.ConversationId)
            .OrderByDescending(m => m.SentAt)
            .Select(m => m.Content)
            .FirstOrDefault(),

        LastSenderType = _context.ChatMessages
            .Where(m => m.ConversationId == x.ConversationId)
            .OrderByDescending(m => m.SentAt)
            .Select(m => m.SenderType)
            .FirstOrDefault()
    })
    .ToListAsync();

        var waitingCount = await _context.ChatConversations
     .CountAsync(x =>
         x.Status == "Waiting" &&
         x.AssignedStaffAccountId == null);
        var activeCount = await _context.ChatConversations
            .CountAsync(x => x.Status == "Active");

        return Ok(new
        {
            success = true,
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(
                totalCount / (double)pageSize),
            statistics = new
            {
                waitingCount,
                activeCount
            }
        });
    }

    // Nhân viên tải lịch sử hội thoại.
    // Khach tao/cap nhat ho so tu van.
    // POST: api/chat/conversations/{id}/lead
    // Header: X-Chat-Token
    [HttpGet("staff/conversations/{id:guid}/messages")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> GetStaffMessages(Guid id)
    {
        var exists = await _context.ChatConversations
            .AnyAsync(x => x.ConversationId == id);

        if (!exists)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy hội thoại."
            });
        }

        var messages = await _context.ChatMessages
            .AsNoTracking()
            .Where(x => x.ConversationId == id)
            .OrderBy(x => x.SentAt)
            .Select(x => new
            {
                x.ChatMessageId,
                x.SenderType,
                x.Content,
                x.SentAt,
                x.StaffAccountId,

                SenderName = x.StaffAccountId.HasValue
    ? _context.StaffAccounts
        .Where(s =>
            s.StaffAccountId == x.StaffAccountId.Value)
        .Select(s => s.FullName)
        .FirstOrDefault()
    : x.SenderType == "Visitor"
        ? "Khách hàng"
        : x.SenderType == "Bot"
            ? "Trợ lý VNPT"
            : "Hệ thống"
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            conversationId = id,
            messages
        });
    }

    // Nhân viên trả lời khách.
    // POST: api/chat/staff/conversations/{id}/messages
    [HttpPost("staff/conversations/{id:guid}/messages")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> SendStaffMessage(
        Guid id,
        [FromBody] SendChatMessageRequest request)
    {
        var staffIdText = User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        if (!int.TryParse(staffIdText, out var staffId))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Không xác định được tài khoản nhân viên."
            });
        }

        var conversation = await _context.ChatConversations
            .FirstOrDefaultAsync(x => x.ConversationId == id);

        if (conversation == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy hội thoại."
            });
        }

        if (conversation.Status == "Closed")
        {
            return BadRequest(new
            {
                success = false,
                message = "Hội thoại đã đóng, không thể gửi thêm tin nhắn."
            });
        }
        if (!conversation.AssignedStaffAccountId.HasValue)
        {
            return Conflict(new
            {
                success = false,
                message = "Hội thoại chưa có người phụ trách. Vui lòng nhận khách trước khi trả lời."
            });
        }

        if (conversation.AssignedStaffAccountId.Value != staffId)
        {
            return StatusCode(StatusCodes.Status403Forbidden, new
            {
                success = false,
                message = "Hội thoại đang do nhân viên khác phụ trách. Bạn không thể gửi tin nhắn."
            });
        }
        var content = request.Content?.Trim();

        if (string.IsNullOrWhiteSpace(content))
        {
            return BadRequest(new
            {
                success = false,
                message = "Vui lòng nhập nội dung tin nhắn."
            });
        }

        if (content.Length > MaxMessageLength)
        {
            return BadRequest(new
            {
                success = false,
                message = $"Tin nhắn không được vượt quá {MaxMessageLength} ký tự."
            });
        }

        var staffName = await _context.StaffAccounts
            .Where(x => x.StaffAccountId == staffId)
            .Select(x => x.FullName)
            .FirstOrDefaultAsync();

        if (string.IsNullOrWhiteSpace(staffName))
        {
            return Unauthorized(new
            {
                success = false,
                message = "Tài khoản nhân viên không hợp lệ."
            });
        }

        var now = DateTime.UtcNow;

        var message = new ChatMessage
        {
            ConversationId = id,
            SenderType = "Staff",
            StaffAccountId = staffId,
            Content = content,
            SentAt = now,
            IsRead = false
        };

        _context.ChatMessages.Add(message);

        conversation.Status = "Active";
        conversation.LastMessageAt = now;

        await _context.SaveChangesAsync();

        var messageData = new
        {
            chatMessageId = message.ChatMessageId,
            conversationId = id,
            senderType = message.SenderType,
            senderName = staffName,
            staffAccountId = staffId,
            content = message.Content,
            sentAt = message.SentAt
        };

        await _hub.Clients
            .Group(ChatHub.GetConversationGroup(id))
            .SendAsync("MessageReceived", messageData);

        await _hub.Clients
            .Group("chat:staff")
            .SendAsync("ConversationUpdated", new
            {
                conversationId = id,
                lastMessage = content,
                lastMessageAt = now,
                status = conversation.Status,
                assignedStaffAccountId = conversation.AssignedStaffAccountId
            });

        return Ok(new
        {
            success = true,
            message = messageData
        });
    }

    // Danh sách nhân viên được phép phụ trách Live Chat.
    // GET: api/chat/staff/assignable-staff
    [HttpGet("staff/assignable-staff")]
    [Authorize(Roles = "ADMIN,MANAGER")]
    public async Task<IActionResult> GetAssignableStaff()
    {
        var staff = await _context.StaffAccounts
            .AsNoTracking()
            .Where(x =>
                x.IsActive &&
                x.Role.IsActive &&
                (x.Role.RoleCode == "ADMIN" ||
                 x.Role.RoleCode == "MANAGER" ||
                 x.Role.RoleCode == "EMPLOYEE"))
            .OrderBy(x => x.FullName)
            .Select(x => new
            {
                staffAccountId = x.StaffAccountId,
                fullName = x.FullName,
                roleCode = x.Role.RoleCode,
                roleName = x.Role.RoleName
            })
            .ToListAsync();

        return Ok(new
        {
            success = true,
            items = staff
        });
    }

    // Phân công, chuyển hoặc bỏ người phụ trách hội thoại.
    // PUT: api/chat/staff/conversations/{id}/assign
    [HttpPut("staff/conversations/{id:guid}/assign")]
    [Authorize(Roles = "ADMIN,MANAGER")]
    public async Task<IActionResult> AssignConversation(
        Guid id,
        [FromBody] AssignChatStaffRequest request)
    {
        var conversation = await _context.ChatConversations
            .FirstOrDefaultAsync(x => x.ConversationId == id);

        if (conversation == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy hội thoại."
            });
        }

        if (conversation.Status == "Closed")
        {
            return BadRequest(new
            {
                success = false,
                message = "Không thể phân công hội thoại đã kết thúc."
            });
        }

        StaffAccount? assignedStaff = null;

        if (request.StaffAccountId.HasValue)
        {
            assignedStaff = await _context.StaffAccounts
                .Include(x => x.Role)
                .FirstOrDefaultAsync(x =>
                    x.StaffAccountId == request.StaffAccountId.Value &&
                    x.IsActive &&
                    x.Role.IsActive &&
                    (x.Role.RoleCode == "ADMIN" ||
                     x.Role.RoleCode == "MANAGER" ||
                     x.Role.RoleCode == "EMPLOYEE"));

            if (assignedStaff == null)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Nhân viên không hợp lệ, đã bị khóa hoặc không có quyền Live Chat."
                });
            }
        }

        conversation.AssignedStaffAccountId =
            assignedStaff?.StaffAccountId;

        await _context.SaveChangesAsync();

        var result = new
        {
            conversationId = conversation.ConversationId,
            assignedStaffAccountId = assignedStaff?.StaffAccountId,
            assignedStaffName = assignedStaff?.FullName,
            status = conversation.Status
        };

        await _hub.Clients
            .Group("chat:staff")
            .SendAsync("ConversationUpdated", result);

        return Ok(new
        {
            success = true,
            message = assignedStaff == null
                ? "Đã bỏ phân công hội thoại."
                : $"Đã phân công cho {assignedStaff.FullName}.",
            data = result
        });
    }
    // Nhân viên đóng hội thoại.
    // PUT: api/chat/staff/conversations/{id}/close
    [HttpPut("staff/conversations/{id:guid}/close")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> CloseConversation(Guid id)
    {
        var conversation = await _context.ChatConversations
            .FirstOrDefaultAsync(x => x.ConversationId == id);

        if (conversation == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy hội thoại."
            });
        }

        if (conversation.Status == "Closed")
        {
            return BadRequest(new
            {
                success = false,
                message = "Hội thoại đã được đóng trước đó."
            });
        }

        conversation.Status = "Closed";
        conversation.ClosedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        await _hub.Clients
            .Group(ChatHub.GetConversationGroup(id))
            .SendAsync("ConversationClosed", new
            {
                conversationId = id,
                closedAt = conversation.ClosedAt
            });

        await _hub.Clients
            .Group("chat:staff")
            .SendAsync("ConversationUpdated", new
            {
                conversationId = id,
                status = "Closed",
                lastMessageAt = conversation.LastMessageAt
            });

        return Ok(new
        {
            success = true,
            message = "Đã đóng hội thoại.",
            conversationId = id,
            status = conversation.Status,
            closedAt = conversation.ClosedAt
        });
    }

    private async Task<ChatConversation?> GetVisitorConversationAsync(
        Guid conversationId)
    {
        var visitorToken = Request.Headers[
            "X-Chat-Token"].ToString();

        if (!ChatHub.IsValidVisitorToken(visitorToken))
        {
            return null;
        }

        var tokenHash = ChatHub.HashVisitorToken(visitorToken);

        return await _context.ChatConversations
            .FirstOrDefaultAsync(x =>
                x.ConversationId == conversationId &&
                x.VisitorTokenHash == tokenHash &&
                x.Status != "Closed");
    }
}



public sealed class SaveChatLeadRequest
{
    [MaxLength(150)]
    public string? FullName { get; set; }

    [MaxLength(20)]
    public string? PhoneNumber { get; set; }

    public int? ServiceId { get; set; }
    public int? SelectedPackageId { get; set; }

    [MaxLength(1000)]
    public string? UsagePurpose { get; set; }

    [MaxLength(100)]
    public string? BudgetRange { get; set; }

    [MaxLength(500)]
    public string? InstallationAddress { get; set; }

    [MaxLength(200)]
    public string? PreferredInstallationTime { get; set; }

    [MaxLength(1000)]
    public string? Preferences { get; set; }

    [MaxLength(2000)]
    public string? CustomerNote { get; set; }

    [MaxLength(30)]
    public string? ContactMethod { get; set; }

    [MaxLength(2000)]
    public string? ChatbotSummary { get; set; }
}
public sealed class AssignChatStaffRequest
{
    public int? StaffAccountId { get; set; }
}
