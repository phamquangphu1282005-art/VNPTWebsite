
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Enums;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/dashboard")]
[Authorize(Roles = "ADMIN,MANAGER")]
public class AdminDashboardController : ControllerBase
{
    private readonly ApplicationDbContext _db;

    public AdminDashboardController(ApplicationDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetDashboard()
    {
        // Múi giờ Việt Nam.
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
            vietnamTimeZone = TimeZoneInfo.Local;
        }

        var utcNow = DateTime.UtcNow;

        var vietnamNow = TimeZoneInfo.ConvertTimeFromUtc(
            utcNow,
            vietnamTimeZone);

        var localStart = DateTime.SpecifyKind(
            vietnamNow.Date,
            DateTimeKind.Unspecified);

        var localEnd = localStart.AddDays(1);

        var monthStart = DateTime.SpecifyKind(
            new DateTime(vietnamNow.Year, vietnamNow.Month, 1),
            DateTimeKind.Unspecified);

        var startUtc = TimeZoneInfo.ConvertTimeToUtc(
            localStart,
            vietnamTimeZone);

        var endUtc = TimeZoneInfo.ConvertTimeToUtc(
            localEnd,
            vietnamTimeZone);

        var monthStartUtc = TimeZoneInfo.ConvertTimeToUtc(
            monthStart,
            vietnamTimeZone);

        var registrations = _db.RegistrationRequests.AsNoTracking();

        // =========================
        // THỐNG KÊ ĐĂNG KÝ
        // =========================

        var totalRegistrations = await registrations.CountAsync();

        var registrationsToday = await registrations.CountAsync(x =>
            x.SubmittedAt >= startUtc &&
            x.SubmittedAt < endUtc);

        var pendingStatuses = new[]
        {
            RegistrationStatus.Submitted,
            RegistrationStatus.Contacted,
            RegistrationStatus.Consulting,
            RegistrationStatus.PendingDocuments
        };

        var pendingRegistrations = await registrations.CountAsync(x =>
            pendingStatuses.Contains(x.Status));

        var completedRegistrations = await registrations.CountAsync(x =>
            x.Status == RegistrationStatus.Completed);

        var rejectedRegistrations = await registrations.CountAsync(x =>
            x.Status == RegistrationStatus.Rejected);

        var activeServices = await _db.Services.CountAsync(x =>
            x.IsActive);

        var activePackages = await _db.ServicePackages.CountAsync(x =>
            x.IsActive && x.Service.IsActive);

        var activeStaffAccounts = await _db.StaffAccounts.CountAsync(x =>
            x.IsActive && x.Role.IsActive);

        // =========================
        // DOANH THU THỰC TẾ
        // =========================

        // Lấy các lần chuyển sang Completed.
        // Mỗi đăng ký chỉ lấy lần xác nhận đầu tiên để tránh cộng trùng.
        var completedHistoryRows = await _db.RegistrationHistories
            .AsNoTracking()
            .Where(x => x.NewStatus == RegistrationStatus.Completed)
            .Select(x => new
            {
                x.RegistrationRequestId,
                x.ChangedAt,
                x.ChangedByName
            })
            .OrderBy(x => x.ChangedAt)
            .ToListAsync();

        var firstCompletedEvents = completedHistoryRows
            .GroupBy(x => x.RegistrationRequestId)
            .Select(group => group.First())
            .ToList();

        // Chỉ lấy những đăng ký đã hoàn thành trong tháng hiện tại.
        var monthlyCompletedEvents = firstCompletedEvents
            .Where(x =>
                x.ChangedAt >= monthStartUtc &&
                x.ChangedAt < endUtc)
            .ToList();

        var monthlyRegistrationIds = monthlyCompletedEvents
            .Select(x => x.RegistrationRequestId)
            .Distinct()
            .ToList();

        // Lấy giá gói cước và thông tin dịch vụ.
        var completedRegistrationDetails = monthlyRegistrationIds.Count == 0
            ? new List<CompletedRegistrationData>()
            : await registrations
                .Where(x => monthlyRegistrationIds.Contains(
                    x.RegistrationRequestId))
                .Select(x => new CompletedRegistrationData
                {
                    RegistrationRequestId = x.RegistrationRequestId,
                    PackageId = x.ServicePackageId,
                    PackageName = x.ServicePackage != null
                        ? x.ServicePackage.PackageName
                        : "Chưa xác định gói cước",
                    Price = x.ServicePackage != null
                        ? x.ServicePackage.Price
                        : 0m,
                    ServiceName = x.Service.ServiceName
                })
                .ToListAsync();

        var registrationDetailMap = completedRegistrationDetails
            .ToDictionary(x => x.RegistrationRequestId);

        // Ghép sự kiện hoàn thành với giá gói cước.
        var recognizedRevenue = monthlyCompletedEvents
            .Where(x => registrationDetailMap.ContainsKey(
                x.RegistrationRequestId))
            .Select(x =>
            {
                var detail = registrationDetailMap[x.RegistrationRequestId];

                return new
                {
                    x.RegistrationRequestId,
                    x.ChangedAt,
                    EmployeeName = string.IsNullOrWhiteSpace(x.ChangedByName)
                        ? "Chưa xác định"
                        : x.ChangedByName.Trim(),
                    detail.PackageId,
                    detail.PackageName,
                    detail.ServiceName,
                    detail.Price
                };
            })
            .ToList();

        var todayRevenueItems = recognizedRevenue
            .Where(x =>
                x.ChangedAt >= startUtc &&
                x.ChangedAt < endUtc)
            .ToList();

        var todayRevenue = todayRevenueItems.Sum(x => x.Price);
        var monthRevenue = recognizedRevenue.Sum(x => x.Price);

        // Doanh thu theo gói cước trong tháng.
        var revenueByPackage = recognizedRevenue
            .GroupBy(x => new
            {
                x.PackageId,
                x.PackageName
            })
            .Select(group => new
            {
                packageId = group.Key.PackageId,
                packageName = group.Key.PackageName,
                registrationCount = group.Count(),
                revenue = group.Sum(x => x.Price)
            })
            .OrderByDescending(x => x.revenue)
            .ToList();

        // Doanh thu theo người trực tiếp xác nhận.
        var revenueByEmployee = recognizedRevenue
            .GroupBy(x => x.EmployeeName)
            .Select(group => new
            {
                employeeName = group.Key,
                registrationCount = group.Count(),
                revenue = group.Sum(x => x.Price)
            })
            .OrderByDescending(x => x.revenue)
            .ToList();

        // =========================
        // THỐNG KÊ TRẠNG THÁI
        // =========================

        var statusStatistics = await registrations
            .GroupBy(x => x.Status)
            .Select(group => new
            {
                Status = group.Key,
                Count = group.Count()
            })
            .ToListAsync();

        // =========================
        // TOP DỊCH VỤ
        // =========================

        var serviceStatistics = await registrations
            .GroupBy(x => new
            {
                x.ServiceId,
                x.Service.ServiceName
            })
            .Select(group => new
            {
                serviceId = group.Key.ServiceId,
                serviceName = group.Key.ServiceName,
                registrationCount = group.Count()
            })
            .OrderByDescending(x => x.registrationCount)
            .Take(5)
            .ToListAsync();

        // =========================
        // ĐĂNG KÝ GẦN ĐÂY
        // =========================

        var recentRegistrations = await registrations
            .OrderByDescending(x => x.SubmittedAt)
            .Take(8)
            .Select(x => new
            {
                x.RegistrationRequestId,
                x.RequestCode,
                customerName = x.Customer.FullName,
                customerPhone = x.Customer.PhoneNumber,
                serviceName = x.Service.ServiceName,
                packageName = x.ServicePackage != null
                    ? x.ServicePackage.PackageName
                    : null,
                status = x.Status.ToString(),
                x.SubmittedAt
            })
            .ToListAsync();

        // =========================
        // TRẢ KẾT QUẢ
        // =========================

        return Ok(new
        {
            generatedAt = utcNow,

            today = new
            {
                date = vietnamNow.ToString("yyyy-MM-dd"),
                registrations = registrationsToday,
                completedRegistrations = todayRevenueItems.Count,
                revenue = todayRevenue
            },

            month = new
            {
                date = vietnamNow.ToString("yyyy-MM"),
                completedRegistrations = recognizedRevenue.Count,
                revenue = monthRevenue
            },

            summary = new
            {
                totalRegistrations,
                pendingRegistrations,
                completedRegistrations,
                rejectedRegistrations,
                activeServices,
                activePackages,
                activeStaffAccounts
            },

            revenueByPackage,
            revenueByEmployee,

            statusStatistics = statusStatistics.Select(x => new
            {
                status = x.Status.ToString(),
                count = x.Count
            }),

            topServices = serviceStatistics,
            recentRegistrations
        });
    }

    private class CompletedRegistrationData
    {
        public int RegistrationRequestId { get; set; }
        public int? PackageId { get; set; }
        public string PackageName { get; set; } = string.Empty;
        public decimal Price { get; set; }
        public string ServiceName { get; set; } = string.Empty;
    }
}
