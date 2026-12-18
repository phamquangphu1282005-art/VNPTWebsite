using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Entities.Registrations;
using VNPT.Domain.Enums;
using VNPT.Infrastructure.Data;
using VNPT.Domain.Entities.Subscriptions;
namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/registrations")]
[Authorize]
public class AdminRegistrationsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminRegistrationsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/admin/registrations?keyword=&status=&page=1&pageSize=10
    [HttpGet]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]

    public async Task<IActionResult> GetRegistrations(
    [FromQuery] string? keyword,
    [FromQuery] string? status,
    [FromQuery] int page = 1,
    [FromQuery] int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 5, 100);

        var query = _context.RegistrationRequests
            .AsNoTracking()
            .Include(x => x.Customer)
            .Include(x => x.Service)
            .Include(x => x.ServicePackage)
            .AsQueryable();

        // Tìm kiếm
        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.RequestCode.Contains(term) ||
                x.Customer.FullName.Contains(term) ||
                x.Customer.PhoneNumber.Contains(term));
        }

        // Lọc trạng thái
        if (!string.IsNullOrWhiteSpace(status) &&
            Enum.TryParse<RegistrationStatus>(
                status,
                true,
                out var parsedStatus) &&
            Enum.IsDefined(parsedStatus))
        {
            query = query.Where(x => x.Status == parsedStatus);
        }

        var totalCount = await query.CountAsync();

        // Xác định đầu ngày hôm nay theo giờ Việt Nam
        var vietnamTimeZone = TimeZoneInfo.FindSystemTimeZoneById(
            "SE Asia Standard Time"
        );

        var todayInVietnam = TimeZoneInfo.ConvertTimeFromUtc(
            DateTime.UtcNow,
            vietnamTimeZone
        ).Date;

        var todayStartUtc = TimeZoneInfo.ConvertTimeToUtc(
            todayInVietnam,
            vietnamTimeZone
        );

        var tomorrowStartUtc = TimeZoneInfo.ConvertTimeToUtc(
            todayInVietnam.AddDays(1),
            vietnamTimeZone
        );

        // Lịch sử xử lý trong ngày
        var todayHistories = _context.RegistrationHistories
            .AsNoTracking()
            .Where(x =>
                x.ChangedAt >= todayStartUtc &&
                x.ChangedAt < tomorrowStartUtc
            );

        // Tổng số hồ sơ đã được xử lý hôm nay
        // Mỗi hồ sơ chỉ tính một lần dù có nhiều lần đổi trạng thái
        var processedToday = await todayHistories
            .Select(x => x.RegistrationRequestId)
            .Distinct()
            .CountAsync();

        // Số hồ sơ được duyệt hôm nay
        var approvedToday = await todayHistories
            .Where(x => x.NewStatus == RegistrationStatus.Approved)
            .Select(x => x.RegistrationRequestId)
            .Distinct()
            .CountAsync();

        // Số hồ sơ hoàn tất hôm nay
        var completedToday = await todayHistories
            .Where(x => x.NewStatus == RegistrationStatus.Completed)
            .Select(x => x.RegistrationRequestId)
            .Distinct()
            .CountAsync();

        // Sắp xếp ưu tiên
        var items = await query
            .OrderBy(x =>
                x.Status == RegistrationStatus.Completed ||
                x.Status == RegistrationStatus.Rejected ||
                x.Status == RegistrationStatus.Cancelled
                    ? 2
                    : x.SubmittedAt < todayStartUtc
                        ? 0
                        : 1
            )
            // Hồ sơ tồn: cũ nhất lên trước
            // Hồ sơ hôm nay: theo thứ tự đăng ký
            // Hồ sơ kết thúc: được đưa xuống cuối
            .ThenBy(x =>
                x.Status == RegistrationStatus.Completed ||
                x.Status == RegistrationStatus.Rejected ||
                x.Status == RegistrationStatus.Cancelled
                    ? DateTime.MaxValue
                    : x.SubmittedAt
            )
            .ThenByDescending(x =>
                x.Status == RegistrationStatus.Completed ||
                x.Status == RegistrationStatus.Rejected ||
                x.Status == RegistrationStatus.Cancelled
                    ? x.SubmittedAt
                    : DateTime.MinValue
            )
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.RegistrationRequestId,
                x.RequestCode,
                CustomerName = x.Customer.FullName,
                CustomerPhone = x.Customer.PhoneNumber,
                CustomerEmail = x.Customer.Email,
                ServiceName = x.Service.ServiceName,
                PackageName = x.ServicePackage != null
                    ? x.ServicePackage.PackageName
                    : null,
                PackagePrice = x.PackagePriceSnapshot,
                DurationMonths = x.DurationMonths,
                x.InstallationAddress,
                x.CustomerNote,
                Status = x.Status.ToString(),
                x.SubmittedAt,
                x.UpdatedAt
            })
            .ToListAsync();

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(
        totalCount / (double)pageSize
    ),
            statistics = new
            {
                processedToday,
                approvedToday,
                completedToday
            }
        });
    }


    // GET: api/admin/registrations/1
    [HttpGet("{id:int}")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> GetRegistrationDetail(int id)
    {
        var item = await _context.RegistrationRequests
            .AsNoTracking()
            .Include(x => x.Customer)
            .Include(x => x.Service)
            .Include(x => x.ServicePackage)
            .Include(x => x.Histories)
            .Where(x => x.RegistrationRequestId == id)
            .Select(x => new
            {
                x.RegistrationRequestId,
                x.RequestCode,
                Customer = new
                {
                    x.Customer.CustomerId,
                    x.Customer.CustomerCode,
                    x.Customer.FullName,
                    x.Customer.PhoneNumber,
                    x.Customer.Email,
                    x.Customer.Address,
                    x.Customer.Province,
                    x.Customer.District,
                    x.Customer.Ward
                },
                Service = new
                {
                    x.Service.ServiceId,
                    x.Service.ServiceName
                },
                Package = x.ServicePackage == null
    ? null
    : new
    {
        x.ServicePackage.ServicePackageId,
        x.ServicePackage.PackageName,
        Price = x.PackagePriceSnapshot,
        x.ServicePackage.BillingCycle
    },
                DurationMonths = x.DurationMonths,
                x.InstallationAddress,
                x.CustomerNote,
                Status = x.Status.ToString(),
                x.SubmittedAt,
                x.UpdatedAt,
                History = x.Histories
                    .OrderByDescending(h => h.ChangedAt)
                    .Select(h => new
                    {
                        PreviousStatus = h.PreviousStatus.HasValue
                            ? h.PreviousStatus.Value.ToString()
                            : null,
                        NewStatus = h.NewStatus.ToString(),
                        h.Note,
                        h.ChangedByName,
                        h.ChangedAt
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (item == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy yêu cầu đăng ký."
            });
        }

        return Ok(item);
    }

    // PUT: api/admin/registrations/1/status
    [HttpPut("{id:int}/status")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> UpdateStatus(
        int id,
        [FromBody] UpdateRegistrationStatusRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Status) ||
            !Enum.TryParse<RegistrationStatus>(
                request.Status.Trim(),
                true,
                out var newStatus) ||
            !Enum.IsDefined(newStatus))
        {
            return BadRequest(new
            {
                success = false,
                message = "Trạng thái đăng ký không hợp lệ."
            });
        }

        if (request.Note?.Length > 1000)
        {
            return BadRequest(new
            {
                success = false,
                message = "Ghi chú không được vượt quá 1000 ký tự."
            });
        }

        var registration = await _context.RegistrationRequests
            .Include(x => x.Histories)
            .FirstOrDefaultAsync(x => x.RegistrationRequestId == id);

        if (registration == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy yêu cầu đăng ký."
            });
        }

        var oldStatus = registration.Status;

        if (oldStatus == newStatus &&
     oldStatus != RegistrationStatus.Contacted)
        {
            return BadRequest(new
            {
                success = false,
                message = "Yêu cầu đang ở trạng thái này rồi."
            });
        }

        if (!CanChangeStatus(oldStatus, newStatus))
        {
            return BadRequest(new
            {
                success = false,
                message = $"Không thể chuyển từ {oldStatus} sang {newStatus}."
            });
        }

        var changedBy =
            User.FindFirst("fullName")?.Value ??
            User.FindFirst(ClaimTypes.Name)?.Value ??
            "Nhân viên";

        var now = DateTime.UtcNow;

        registration.Status = newStatus;
        registration.UpdatedAt = now;

        registration.Histories.Add(new RegistrationHistory
        {
            PreviousStatus = oldStatus,
            NewStatus = newStatus,
            Note = string.IsNullOrWhiteSpace(request.Note)
          ? $"Cập nhật trạng thái: {oldStatus} → {newStatus}."
          : request.Note.Trim(),
            ChangedByName = changedBy,
            ChangedAt = now
        });

        // Chỉ tạo thuê bao khi hồ sơ vừa chuyển sang Completed.
        if (newStatus == RegistrationStatus.Completed &&
            oldStatus != RegistrationStatus.Completed)
        {
            var existingSubscription = await _context.Subscriptions
                .AnyAsync(x => x.RegistrationRequestId == registration.RegistrationRequestId);

            if (!existingSubscription)
            {
                if (registration.ServicePackageId == null ||
                    registration.DurationMonths == null ||
                    registration.PackagePriceSnapshot == null)
                {
                    return BadRequest(new
                    {
                        success = false,
                        message = "Hồ sơ thiếu gói cước, thời hạn hoặc giá đã chốt nên chưa thể tạo thuê bao."
                    });
                }

                var durationDays = registration.DurationMonths.Value switch
                {
                    1 => 30,
                    6 => 180,
                    12 => 365,
                    _ => 0
                };

                if (durationDays == 0)
                {
                    return BadRequest(new
                    {
                        success = false,
                        message = "Thời hạn gói chưa có quy tắc quy đổi sang số ngày."
                    });
                }

                _context.Subscriptions.Add(new Subscription
                {
                    RegistrationRequestId = registration.RegistrationRequestId,
                    StartAt = now,
                    ExpiresAt = now.AddDays(durationDays),
                    DurationMonths = registration.DurationMonths.Value,
                    DurationDays = durationDays,
                    PriceSnapshot = registration.PackagePriceSnapshot.Value,
                    Status = SubscriptionStatus.Active,
                    AssignedEmployeeId = registration.AssignedEmployeeId,
                    CreatedAt = now
                });
            }
        }

        await _context.SaveChangesAsync();
        return Ok(new
        {
            success = true,
            message = "Cập nhật trạng thái thành công.",
            registrationRequestId = id,
            previousStatus = oldStatus.ToString(),
            status = newStatus.ToString(),
            changedBy,
            changedAt = now
        });
    }

    private static bool CanChangeStatus(
    RegistrationStatus current,
    RegistrationStatus next)
    {
        // Hai thao tác chính của trang tiếp nhận đăng ký
        if (next == RegistrationStatus.Completed)
        {
            return current is
                RegistrationStatus.Submitted or
                RegistrationStatus.Contacted or
                RegistrationStatus.Consulting or
                RegistrationStatus.PendingDocuments or
                RegistrationStatus.Approved;
        }

        if (next == RegistrationStatus.Contacted)
        {
            return current is
                RegistrationStatus.Submitted or
                RegistrationStatus.Contacted or
                RegistrationStatus.Consulting or
                RegistrationStatus.PendingDocuments or
                RegistrationStatus.Approved;
        }

        // Giữ khả năng xử lý các trạng thái cũ
        return current switch
        {
            RegistrationStatus.Submitted =>
                next == RegistrationStatus.Cancelled,

            RegistrationStatus.Contacted =>
                next is RegistrationStatus.Rejected
                    or RegistrationStatus.Cancelled,

            RegistrationStatus.Consulting =>
                next is RegistrationStatus.Rejected
                    or RegistrationStatus.Cancelled,

            RegistrationStatus.PendingDocuments =>
                next is RegistrationStatus.Rejected
                    or RegistrationStatus.Cancelled,

            RegistrationStatus.Approved =>
                next == RegistrationStatus.Cancelled,

            _ => false
        };
    }
}

public class UpdateRegistrationStatusRequest
{
    public string Status { get; set; } = string.Empty;

    public string? Note { get; set; }
}
