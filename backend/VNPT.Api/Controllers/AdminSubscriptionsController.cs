
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Entities.Subscriptions;
using VNPT.Domain.Enums;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/subscriptions")]
[Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
public class AdminSubscriptionsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminSubscriptionsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/admin/subscriptions
    [HttpGet]
    public async Task<IActionResult> GetSubscriptions(
        [FromQuery] string? keyword,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 5, 100);

        var query = _context.Subscriptions
            .AsNoTracking()
            .Include(x => x.RegistrationRequest)
                .ThenInclude(x => x.Customer)
            .Include(x => x.RegistrationRequest)
                .ThenInclude(x => x.Service)
            .Include(x => x.RegistrationRequest)
                .ThenInclude(x => x.ServicePackage)
            .Include(x => x.AssignedEmployee)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.RegistrationRequest.Customer.FullName.Contains(term) ||
                x.RegistrationRequest.Customer.PhoneNumber.Contains(term) ||
                x.RegistrationRequest.RequestCode.Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(status) &&
            Enum.TryParse<SubscriptionStatus>(status, true, out var parsedStatus))
        {
            query = query.Where(x => x.Status == parsedStatus);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderBy(x => x.ExpiresAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.SubscriptionId,
                x.RegistrationRequestId,
                x.RegistrationRequest.RequestCode,
                CustomerName = x.RegistrationRequest.Customer.FullName,
                CustomerPhone = x.RegistrationRequest.Customer.PhoneNumber,
                CustomerEmail = x.RegistrationRequest.Customer.Email,
                ServiceName = x.RegistrationRequest.Service.ServiceName,
                PackageName = x.RegistrationRequest.ServicePackage != null
                    ? x.RegistrationRequest.ServicePackage.PackageName
                    : null,
                x.StartAt,
                x.ExpiresAt,
                x.DurationMonths,
                x.DurationDays,
                x.PriceSnapshot,
                Status = x.Status.ToString(),
                AssignedEmployeeName = x.AssignedEmployee != null
                    ? x.AssignedEmployee.FullName
                    : null,
                LatestContact = x.ContactHistories
                    .OrderByDescending(h => h.ContactedAt)
                    .Select(h => new
                    {
                        h.ContactedByName,
                        h.ContactedAt,
                        h.Result,
                        h.Note,
                        h.FollowUpAt
                    })
                    .FirstOrDefault()
            })
            .ToListAsync();

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    // GET: api/admin/subscriptions/expiring
    // Chỉ lấy thuê bao còn đúng 7 ngày theo lịch Việt Nam.
    [HttpGet("expiring")]
    public async Task<IActionResult> GetExpiringSubscriptions()
    {
        var vietnamTimeZone =
            TimeZoneInfo.FindSystemTimeZoneById("SE Asia Standard Time");

        var todayInVietnam = TimeZoneInfo.ConvertTimeFromUtc(
            DateTime.UtcNow,
            vietnamTimeZone
        ).Date;

        var targetDate = todayInVietnam.AddDays(7);

        var targetStartUtc = TimeZoneInfo.ConvertTimeToUtc(
            DateTime.SpecifyKind(targetDate, DateTimeKind.Unspecified),
            vietnamTimeZone
        );

        var nextDayStartUtc = TimeZoneInfo.ConvertTimeToUtc(
            DateTime.SpecifyKind(targetDate.AddDays(1), DateTimeKind.Unspecified),
            vietnamTimeZone
        );

        var items = await _context.Subscriptions
            .AsNoTracking()
            .Where(x =>
                x.Status == SubscriptionStatus.Active &&
                x.ExpiresAt >= targetStartUtc &&
                x.ExpiresAt < nextDayStartUtc)
            .Include(x => x.RegistrationRequest)
                .ThenInclude(x => x.Customer)
            .Include(x => x.RegistrationRequest)
                .ThenInclude(x => x.Service)
            .Include(x => x.RegistrationRequest)
                .ThenInclude(x => x.ServicePackage)
            .Include(x => x.AssignedEmployee)
            .OrderBy(x => x.ExpiresAt)
            .Select(x => new
            {
                x.SubscriptionId,
                x.RegistrationRequest.RequestCode,
                CustomerName = x.RegistrationRequest.Customer.FullName,
                CustomerPhone = x.RegistrationRequest.Customer.PhoneNumber,
                ServiceName = x.RegistrationRequest.Service.ServiceName,
                PackageName = x.RegistrationRequest.ServicePackage != null
                    ? x.RegistrationRequest.ServicePackage.PackageName
                    : null,
                x.ExpiresAt,
                x.PriceSnapshot,
                AssignedEmployeeName = x.AssignedEmployee != null
                    ? x.AssignedEmployee.FullName
                    : null,
                LatestContact = x.ContactHistories
                    .OrderByDescending(h => h.ContactedAt)
                    .Select(h => new
                    {
                        h.ContactedByName,
                        h.ContactedAt,
                        h.Result,
                        h.Note,
                        h.FollowUpAt
                    })
                    .FirstOrDefault()
            })
            .ToListAsync();

        return Ok(new
        {
            alertDays = 7,
            totalCount = items.Count,
            items
        });
    }

    // GET: api/admin/subscriptions/1/contacts
    [HttpGet("{id:int}/contacts")]
    public async Task<IActionResult> GetContactHistory(int id)
    {
        var exists = await _context.Subscriptions
            .AnyAsync(x => x.SubscriptionId == id);

        if (!exists)
        {
            return NotFound(new { message = "Không tìm thấy thuê bao." });
        }

        var histories = await _context.SubscriptionContactHistories
            .AsNoTracking()
            .Where(x => x.SubscriptionId == id)
            .OrderByDescending(x => x.ContactedAt)
            .Select(x => new
            {
                x.SubscriptionContactHistoryId,
                x.ContactedByName,
                x.ContactedAt,
                x.Result,
                x.Note,
                x.FollowUpAt,
                x.CreatedAt
            })
            .ToListAsync();

        return Ok(histories);
    }

    // POST: api/admin/subscriptions/1/contacts
    [HttpPost("{id:int}/contacts")]
    public async Task<IActionResult> AddContactHistory(
        int id,
        [FromBody] AddSubscriptionContactRequest request)
    {
        var subscription = await _context.Subscriptions
            .FirstOrDefaultAsync(x => x.SubscriptionId == id);

        if (subscription == null)
        {
            return NotFound(new { message = "Không tìm thấy thuê bao." });
        }

        var allowedResults = new[]
        {
            "NoAnswer",
            "Interested",
            "Renewed",
            "NotInterested",
            "CallBack"
        };

        if (string.IsNullOrWhiteSpace(request.Result) ||
            !allowedResults.Contains(
                request.Result.Trim(),
                StringComparer.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "Kết quả liên hệ không hợp lệ."
            });
        }

        if (request.Note?.Length > 1000)
        {
            return BadRequest(new
            {
                message = "Ghi chú không được vượt quá 1000 ký tự."
            });
        }

        var contactedBy =
            User.FindFirst("fullName")?.Value ??
            User.FindFirst(ClaimTypes.Name)?.Value ??
            "Nhân viên";

        var now = DateTime.UtcNow;

        var history = new SubscriptionContactHistory
        {
            SubscriptionId = id,
            ContactedByName = contactedBy,
            ContactedAt = now,
            Result = allowedResults.First(x =>
                x.Equals(request.Result.Trim(), StringComparison.OrdinalIgnoreCase)),
            Note = string.IsNullOrWhiteSpace(request.Note)
                ? null
                : request.Note.Trim(),
            FollowUpAt = request.FollowUpAt?.ToUniversalTime(),
            CreatedAt = now
        };

        _context.SubscriptionContactHistories.Add(history);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Đã lưu lịch sử chăm sóc khách hàng.",
            history = new
            {
                history.SubscriptionContactHistoryId,
                history.ContactedByName,
                history.ContactedAt,
                history.Result,
                history.Note,
                history.FollowUpAt
            }
        });
    }
}

public class AddSubscriptionContactRequest
{
    public string Result { get; set; } = string.Empty;
    public string? Note { get; set; }
    public DateTime? FollowUpAt { get; set; }
}
