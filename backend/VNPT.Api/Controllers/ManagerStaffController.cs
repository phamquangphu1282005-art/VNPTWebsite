using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Enums;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/manager/staff")]
[Authorize(Roles = "ADMIN,MANAGER")]
public class ManagerStaffController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public ManagerStaffController(ApplicationDbContext db)
    {
        _db = db;
    }

    // GET api/admin/manager/staff
    [HttpGet]
    public async Task<IActionResult> GetStaff(
        [FromQuery] string? keyword,
        [FromQuery] bool? isActive,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var staffQuery = _db.StaffAccounts
            .AsNoTracking()
            .Include(x => x.Role)
            .Include(x => x.Employee)
            .Where(x =>
                x.Role.RoleCode == "EMPLOYEE" &&
                x.Employee != null);

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            staffQuery = staffQuery.Where(x =>
                x.FullName.Contains(term) ||
                x.Username.Contains(term) ||
                x.Employee!.EmployeeCode.Contains(term));
        }

        if (isActive.HasValue)
        {
            staffQuery = staffQuery.Where(x =>
                x.IsActive == isActive.Value);
        }

        var totalCount = await staffQuery.CountAsync();

        var staffItems = await staffQuery
            .OrderBy(x => x.FullName)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.StaffAccountId,
                x.Username,
                x.FullName,
                x.Role.RoleCode,
                x.Role.RoleName,
                x.IsActive,
                EmployeeId = x.Employee!.EmployeeId,
                EmployeeCode = x.Employee.EmployeeCode,
                HireDate = x.Employee.HireDate
            })
            .ToListAsync();

        // Lấy lần đầu tiên mỗi đăng ký chuyển sang Completed.
        // Không đếm trùng một đăng ký nếu lịch sử có nhiều bản ghi Completed.
        var completedHistories = await _db.RegistrationHistories
            .AsNoTracking()
            .Where(x =>
                x.NewStatus == RegistrationStatus.Completed &&
                x.ChangedByName != null &&
                x.ChangedByName != "")
            .Select(x => new
            {
                x.RegistrationRequestId,
                x.ChangedByName,
                x.ChangedAt
            })
            .ToListAsync();

        var firstCompleted = completedHistories
            .GroupBy(x => x.RegistrationRequestId)
            .Select(g => g
                .OrderBy(x => x.ChangedAt)
                .First())
            .ToList();

        var monthStartUtc = GetVietnamMonthStartUtc();

        var performance = firstCompleted
            .GroupBy(
                x => NormalizeName(x.ChangedByName),
                StringComparer.OrdinalIgnoreCase)
            .ToDictionary(
                g => g.Key,
                g => new
                {
                    completedTotal = g.Count(),
                    completedThisMonth = g.Count(x =>
                        x.ChangedAt >= monthStartUtc)
                },
                StringComparer.OrdinalIgnoreCase);

        var items = staffItems.Select(x =>
        {
            var key = NormalizeName(x.FullName);

            performance.TryGetValue(key, out var stats);

            return new
            {
                x.StaffAccountId,
                x.EmployeeId,
                x.EmployeeCode,
                x.Username,
                x.FullName,
                x.RoleCode,
                x.RoleName,
                x.IsActive,
                x.HireDate,
                completedTotal = stats?.completedTotal ?? 0,
                completedThisMonth = stats?.completedThisMonth ?? 0
            };
        }).ToList();

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(
                totalCount / (double)pageSize),
            monthStart = monthStartUtc,
            performanceNote =
                "Hiệu suất được thống kê theo tên người xác nhận đăng ký thành công trong lịch sử. " +
                "Hệ thống hiện chưa lưu StaffAccountId trong RegistrationHistory, " +
                "nên số liệu theo tên có thể chưa phân biệt được nhân viên trùng tên."
        });
    }

    private static string NormalizeName(string? name)
    {
        return (name ?? string.Empty).Trim();
    }

    private static DateTime GetVietnamMonthStartUtc()
    {
        TimeZoneInfo vietnamTimeZone;

        try
        {
            vietnamTimeZone = TimeZoneInfo.FindSystemTimeZoneById(
                OperatingSystem.IsWindows()
                    ? "SE Asia Standard Time"
                    : "Asia/Ho_Chi_Minh");
        }
        catch (TimeZoneNotFoundException)
        {
            vietnamTimeZone = TimeZoneInfo.Utc;
        }

        var localNow = TimeZoneInfo.ConvertTimeFromUtc(
            DateTime.UtcNow,
            vietnamTimeZone);

        var localMonthStart = new DateTime(
            localNow.Year,
            localNow.Month,
            1,
            0,
            0,
            0,
            DateTimeKind.Unspecified);

        return TimeZoneInfo.ConvertTimeToUtc(
            localMonthStart,
            vietnamTimeZone);
    }
}
