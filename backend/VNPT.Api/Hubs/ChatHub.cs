using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Hubs;

[AllowAnonymous]
public sealed class ChatHub : Hub
{
    private readonly ApplicationDbContext _context;

    public ChatHub(ApplicationDbContext context)
    {
        _context = context;
    }

    public override async Task OnConnectedAsync()
    {
        // Kết nối của nhân viên: kiểm tra tài khoản và quyền trước.
        if (Context.User?.Identity?.IsAuthenticated == true)
        {
            var staffIdText = Context.User.FindFirst(
                ClaimTypes.NameIdentifier)?.Value;

            var role = Context.User.FindFirst(
                ClaimTypes.Role)?.Value;

            var mustChangePassword = string.Equals(
                Context.User.FindFirst("mustChangePassword")?.Value,
                "true",
                StringComparison.OrdinalIgnoreCase);

            if (!int.TryParse(staffIdText, out var staffId) ||
                role is not ("ADMIN" or "MANAGER" or "EMPLOYEE") ||
                mustChangePassword)
            {
                Context.Abort();
                return;
            }

            var staffIsActive = await _context.StaffAccounts
                .AsNoTracking()
                .AnyAsync(x =>
                    x.StaffAccountId == staffId &&
                    x.IsActive &&
                    x.Role.IsActive &&
                    x.Role.RoleCode == role &&
                    !x.MustChangePassword);

            if (!staffIsActive)
            {
                Context.Abort();
                return;
            }

            Context.Items["ChatStaffId"] = staffId;

            await Groups.AddToGroupAsync(
                Context.ConnectionId,
                "chat:staff");

            await base.OnConnectedAsync();
            return;
        }

        // Kết nối của khách: phải có mã hội thoại và mã phiên bí mật.
        var httpContext = Context.GetHttpContext();

        var conversationText = httpContext?.Request.Query[
            "conversationId"].ToString();

        var visitorToken = httpContext?.Request.Query[
            "visitorToken"].ToString();

        if (!Guid.TryParse(conversationText, out var conversationId) ||
            !IsValidVisitorToken(visitorToken))
        {
            Context.Abort();
            return;
        }

        var tokenHash = HashVisitorToken(visitorToken!);

        var conversationExists = await _context.ChatConversations
            .AsNoTracking()
            .AnyAsync(x =>
                x.ConversationId == conversationId &&
                x.VisitorTokenHash == tokenHash &&
                x.Status != "Closed");

        if (!conversationExists)
        {
            Context.Abort();
            return;
        }

        Context.Items["ChatVisitorConversationId"] = conversationId;

        await Groups.AddToGroupAsync(
            Context.ConnectionId,
            GetConversationGroup(conversationId));

        await base.OnConnectedAsync();
    }

    // Chỉ nhân viên hợp lệ mới được tham gia phòng hội thoại.
    public async Task JoinConversation(Guid conversationId)
    {
        if (Context.User?.Identity?.IsAuthenticated != true)
        {
            throw new HubException("Bạn cần đăng nhập để thực hiện thao tác này.");
        }

        var staffIdText = Context.User.FindFirst(
            ClaimTypes.NameIdentifier)?.Value;

        var role = Context.User.FindFirst(
            ClaimTypes.Role)?.Value;

        var mustChangePassword = string.Equals(
            Context.User.FindFirst("mustChangePassword")?.Value,
            "true",
            StringComparison.OrdinalIgnoreCase);

        if (!int.TryParse(staffIdText, out var staffId) ||
            role is not ("ADMIN" or "MANAGER" or "EMPLOYEE") ||
            mustChangePassword)
        {
            throw new HubException("Tài khoản không có quyền sử dụng Live Chat.");
        }

        var staffIsActive = await _context.StaffAccounts
            .AsNoTracking()
            .AnyAsync(x =>
                x.StaffAccountId == staffId &&
                x.IsActive &&
                x.Role.IsActive &&
                x.Role.RoleCode == role &&
                !x.MustChangePassword);

        if (!staffIsActive)
        {
            throw new HubException("Tài khoản nhân viên không còn hoạt động.");
        }

        var conversationExists = await _context.ChatConversations
            .AsNoTracking()
            .AnyAsync(x => x.ConversationId == conversationId);

        if (!conversationExists)
        {
            throw new HubException("Không tìm thấy hội thoại.");
        }

        await Groups.AddToGroupAsync(
            Context.ConnectionId,
            GetConversationGroup(conversationId));
    }

    public static string GetConversationGroup(Guid conversationId)
    {
        return $"chat:{conversationId:N}";
    }

    public static bool IsValidVisitorToken(string? token)
    {
        return !string.IsNullOrWhiteSpace(token) &&
               token.Length >= 32 &&
               token.Length <= 128;
    }

    public static string HashVisitorToken(string token)
    {
        var bytes = SHA256.HashData(Encoding.UTF8.GetBytes(token));
        return Convert.ToHexString(bytes);
    }
}

