
using Microsoft.EntityFrameworkCore;
using VNPT.Application.DTOs;
using VNPT.Application.Interfaces;
using VNPT.Domain.Entities.Customers;
using VNPT.Domain.Entities.Registrations;
using VNPT.Domain.Enums;
using VNPT.Infrastructure.Data;

namespace VNPT.Infrastructure.Services;

public class RegistrationService : IRegistrationService
{
    private readonly ApplicationDbContext _context;

    public RegistrationService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<int> CreateRegistrationAsync(
        CreateRegistrationRequestDto request)
    {
        var phoneNumber = request.PhoneNumber.Trim();

        var fullName = string.IsNullOrWhiteSpace(request.FullName)
            ? "Khách đăng ký online"
            : request.FullName.Trim();

        var email = string.IsNullOrWhiteSpace(request.Email)
            ? null
            : request.Email.Trim();

        var service = await _context.Services
            .FirstOrDefaultAsync(s =>
                s.ServiceId == request.ServiceId &&
                s.IsActive);

        if (service == null)
        {
            throw new InvalidOperationException(
                "Dịch vụ không tồn tại hoặc hiện không hoạt động.");
        }

        int? durationMonths = null;
        decimal? packagePriceSnapshot = null;

        if (request.ServicePackageId.HasValue)
        {
            if (!request.DurationMonths.HasValue)
            {
                throw new InvalidOperationException(
                    "Vui lòng chọn thời hạn đăng ký.");
            }

            var durationOption = await _context.ServicePackageDurationOptions
                .AsNoTracking()
                .FirstOrDefaultAsync(x =>
                    x.ServicePackageId == request.ServicePackageId.Value &&
                    x.DurationMonths == request.DurationMonths.Value &&
                    x.IsActive &&
                    x.ServicePackage.IsActive &&
                    x.ServicePackage.ServiceId == request.ServiceId);

            if (durationOption == null)
            {
                throw new InvalidOperationException(
                    "Thời hạn đăng ký không hợp lệ hoặc đã ngừng áp dụng.");
            }

            durationMonths = durationOption.DurationMonths;
            packagePriceSnapshot = durationOption.Price;
        }
        else if (request.DurationMonths.HasValue)
        {
            throw new InvalidOperationException(
                "Không thể chọn thời hạn khi chưa chọn gói dịch vụ.");
        }

        var customer = await _context.Customers
            .FirstOrDefaultAsync(c => c.PhoneNumber == phoneNumber);

        if (customer == null)
        {
            customer = new Customer
            {
                CustomerCode = await GenerateCustomerCodeAsync(),
                FullName = fullName,
                PhoneNumber = phoneNumber,
                Email = email,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            _context.Customers.Add(customer);
        }
        else
        {
            if (!string.IsNullOrWhiteSpace(request.FullName))
            {
                customer.FullName = fullName;
            }

            customer.Email = email ?? customer.Email;
            customer.UpdatedAt = DateTime.UtcNow;
        }

        var now = DateTime.UtcNow;

        var registration = new RegistrationRequest
        {
            RequestCode = await GenerateRequestCodeAsync(),
            Customer = customer,
            ServiceId = request.ServiceId,
            ServicePackageId = request.ServicePackageId,
            DurationMonths = durationMonths,
            PackagePriceSnapshot = packagePriceSnapshot,
            InstallationAddress = string.IsNullOrWhiteSpace(
                 request.InstallationAddress)
                 ? null
                 : request.InstallationAddress.Trim(),
            CustomerNote = string.IsNullOrWhiteSpace(request.CustomerNote)
                 ? null
                 : request.CustomerNote.Trim(),
            Status = RegistrationStatus.Submitted,
            SubmittedAt = now
        };

        _context.RegistrationRequests.Add(registration);

        registration.Histories.Add(new RegistrationHistory
        {
            PreviousStatus = null,
            NewStatus = RegistrationStatus.Submitted,
            Note = "Khách hàng gửi yêu cầu đăng ký dịch vụ trực tuyến.",
            ChangedByName = "Khách hàng",
            ChangedAt = now
        });

        await _context.SaveChangesAsync();

        return registration.RegistrationRequestId;
    }

    private async Task<string> GenerateCustomerCodeAsync()
    {
        var today = DateTime.UtcNow.ToString("yyyyMMdd");
        var prefix = $"CUS-{today}-";

        var count = await _context.Customers
            .CountAsync(c => c.CustomerCode.StartsWith(prefix));

        return $"{prefix}{count + 1:0000}";
    }

    private async Task<string> GenerateRequestCodeAsync()
    {
        var today = DateTime.UtcNow.ToString("yyyyMMdd");
        var prefix = $"REG-{today}-";

        var count = await _context.RegistrationRequests
            .CountAsync(r => r.RequestCode.StartsWith(prefix));

        return $"{prefix}{count + 1:0000}";
    }
}
