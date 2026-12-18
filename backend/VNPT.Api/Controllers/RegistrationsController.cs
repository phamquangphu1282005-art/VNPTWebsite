
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Application.DTOs;
using VNPT.Application.Interfaces;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/registrations")]
public class RegistrationsController : ControllerBase
{
    private readonly IRegistrationService _registrationService;
    private readonly ApplicationDbContext _context;

    public RegistrationsController(
        IRegistrationService registrationService,
        ApplicationDbContext context)
    {
        _registrationService = registrationService;
        _context = context;
    }

    [HttpPost]
    public async Task<IActionResult> CreateRegistration(
        [FromBody] CreateRegistrationRequestDto request)
    {
        try
        {
            var registrationId =
                await _registrationService.CreateRegistrationAsync(request);

            var requestCode = await _context.RegistrationRequests
                .Where(x => x.RegistrationRequestId == registrationId)
                .Select(x => x.RequestCode)
                .FirstOrDefaultAsync();

            return Ok(new
            {
                success = true,
                message = "Gửi yêu cầu đăng ký dịch vụ thành công.",
                registrationRequestId = registrationId,
                requestCode
            });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new
            {
                success = false,
                message = ex.Message
            });
        }
    }

    [HttpGet("track")]
    public async Task<IActionResult> TrackRegistration(
        [FromQuery] string requestCode,
        [FromQuery] string phoneNumber)
    {
        if (string.IsNullOrWhiteSpace(requestCode) ||
            string.IsNullOrWhiteSpace(phoneNumber))
        {
            return BadRequest(new
            {
                success = false,
                message = "Vui lòng nhập mã yêu cầu và số điện thoại."
            });
        }

        requestCode = requestCode.Trim().ToUpperInvariant();
        phoneNumber = phoneNumber.Trim();

        if (requestCode.Length > 30 || phoneNumber.Length > 20)
        {
            return BadRequest(new
            {
                success = false,
                message = "Thông tin tra cứu không hợp lệ."
            });
        }

        var registration = await _context.RegistrationRequests
            .AsNoTracking()
            .Where(x =>
                x.RequestCode == requestCode &&
                x.Customer.PhoneNumber == phoneNumber)
            .Select(x => new
            {
                x.RequestCode,
                CustomerName = x.Customer.FullName,
                ServiceName = x.Service.ServiceName,
                PackageName = x.ServicePackage != null
                    ? x.ServicePackage.PackageName
                    : null,
                Status = x.Status.ToString(),
                x.SubmittedAt,
                x.UpdatedAt,
                History = x.Histories
                    .OrderBy(h => h.ChangedAt)
                    .Select(h => new
                    {
                        Status = h.NewStatus.ToString(),
                        h.ChangedAt
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (registration == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy yêu cầu. Vui lòng kiểm tra lại mã yêu cầu và số điện thoại."
            });
        }

        return Ok(new
        {
            success = true,
            data = registration
        });
    }
}
