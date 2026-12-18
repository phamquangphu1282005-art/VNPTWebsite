
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Application.DTOs;
using VNPT.Application.Interfaces;
using VNPT.Domain.Entities.Consultations;
using VNPT.Domain.Entities.Registrations;
using VNPT.Domain.Enums;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/consultations")]
public class ConsultationsController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly IRegistrationService _registrationService;

    public ConsultationsController(
        ApplicationDbContext context,
        IRegistrationService registrationService)
    {
        _context = context;
        _registrationService = registrationService;
    }

    // Khách hàng gửi yêu cầu tư vấn - không cần đăng nhập.
    // POST: api/consultations
    [HttpPost]
    [AllowAnonymous]
    public async Task<IActionResult> Create(
        [FromBody] CreateConsultationRequestDto request)
    {
        var fullName = request.FullName.Trim();
        var phoneNumber = request.PhoneNumber.Trim();

        if (fullName.Length < 2 || phoneNumber.Length == 0)
        {
            return BadRequest(new
            {
                success = false,
                message = "Vui lòng nhập đầy đủ họ tên và số điện thoại."
            });
        }

        var service = await _context.Services
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.ServiceId == request.ServiceId &&
                x.IsActive);

        if (service == null)
        {
            return BadRequest(new
            {
                success = false,
                message = "Dịch vụ không tồn tại hoặc đã ngừng kinh doanh."
            });
        }

        if (request.ServicePackageId.HasValue)
        {
            var packageExists = await _context.ServicePackages
                .AsNoTracking()
                .AnyAsync(x =>
                    x.ServicePackageId == request.ServicePackageId.Value &&
                    x.ServiceId == request.ServiceId &&
                    x.IsActive);

            if (!packageExists)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Gói dịch vụ không hợp lệ hoặc đã ngừng kinh doanh."
                });
            }
        }

        var now = DateTime.UtcNow;

        var consultation = new ConsultationRequest
        {
            RequestCode = GenerateRequestCode(),
            FullName = fullName,
            PhoneNumber = phoneNumber,
            ServiceId = request.ServiceId,
            ServicePackageId = request.ServicePackageId,
            DurationMonths = request.DurationMonths,
            Status = "New",
            SubmittedAt = now
        };

        _context.ConsultationRequests.Add(consultation);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Gửi yêu cầu tư vấn thành công. Nhân viên sẽ liên hệ với bạn.",
            data = new
            {
                consultation.ConsultationRequestId,
                consultation.RequestCode,
                consultation.FullName,
                consultation.PhoneNumber,
                consultation.Status,
                consultation.SubmittedAt
            }
        });
    }

    // Nhân viên xem danh sách yêu cầu tư vấn.
    // GET: api/consultations?keyword=&status=&page=1&pageSize=10
    [HttpGet]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> GetList(
        [FromQuery] string? keyword,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 5, 100);

        var query = _context.ConsultationRequests
            .AsNoTracking()
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.RequestCode.Contains(term) ||
                x.FullName.Contains(term) ||
                x.PhoneNumber.Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            var normalizedStatus = status.Trim();

            if (!IsValidStatus(normalizedStatus))
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Trạng thái tìm kiếm không hợp lệ."
                });
            }

            query = query.Where(x => x.Status == normalizedStatus);
        }

        var totalCount = await query.CountAsync();

        var items = await query
      .OrderBy(x =>
          x.Status == "Registered" || x.Status == "Declined"
              ? 1
              : 0)
      .ThenByDescending(x => x.SubmittedAt)
      .ThenByDescending(x => x.ConsultationRequestId)
      .Skip((page - 1) * pageSize)
              .Take(pageSize)
              .Select(x => new
              {
                  x.ConsultationRequestId,
                  x.RequestCode,
                  x.FullName,
                  x.PhoneNumber,
                  x.ServiceId,
                  x.ServicePackageId,
                  x.DurationMonths,

                  x.FinalServicePackageId,
                  x.FinalDurationMonths,
                  x.AgreedByName,
                  x.AgreedAt,

                  ServiceName = _context.Services
                      .Where(s => s.ServiceId == x.ServiceId)
                      .Select(s => s.ServiceName)
                      .FirstOrDefault(),

                  PackageName = _context.ServicePackages
                      .Where(p => p.ServicePackageId == x.ServicePackageId)
                      .Select(p => p.PackageName)
                      .FirstOrDefault(),
                  FinalPackageName = _context.ServicePackages
    .Where(p => p.ServicePackageId == x.FinalServicePackageId)
    .Select(p => p.PackageName)
    .FirstOrDefault(),
                  x.Status,
                  x.AdminNote,
                  x.SubmittedAt,
                  x.UpdatedAt
              })
              .ToListAsync();

        return Ok(new
        {
            success = true,
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    // Nhân viên xem chi tiết một yêu cầu.
    // GET: api/consultations/1
    [HttpGet("{id:int}")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> GetDetail(int id)
    {
        var item = await _context.ConsultationRequests
            .AsNoTracking()
            .Where(x => x.ConsultationRequestId == id)
            .Select(x => new
            {
                x.ConsultationRequestId,
                x.RequestCode,
                x.FullName,
                x.PhoneNumber,
                x.ServiceId,
                x.ServicePackageId,
                x.DurationMonths,
                x.FinalServicePackageId,
                x.FinalDurationMonths,
                x.AgreedByName,
                x.AgreedAt,
                ServiceName = _context.Services
                    .Where(s => s.ServiceId == x.ServiceId)
                    .Select(s => s.ServiceName)
                    .FirstOrDefault(),

                PackageName = _context.ServicePackages
                    .Where(p => p.ServicePackageId == x.ServicePackageId)
                    .Select(p => p.PackageName)
                    .FirstOrDefault(),
                FinalPackageName = _context.ServicePackages
    .Where(p => p.ServicePackageId == x.FinalServicePackageId)
    .Select(p => p.PackageName)
    .FirstOrDefault(),

                x.Status,
                x.AdminNote,
                x.SubmittedAt,
                x.UpdatedAt
            })
            .FirstOrDefaultAsync();

        if (item == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy yêu cầu tư vấn."
            });
        }

        return Ok(new
        {
            success = true,
            data = item
        });
    }

    // Nhân viên xác nhận đã liên hệ khách.
    // PUT: api/consultations/1/contact
    [HttpPut("{id:int}/contact")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> MarkContacted(int id)
    {
        var item = await _context.ConsultationRequests
            .FirstOrDefaultAsync(x => x.ConsultationRequestId == id);

        if (item == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy yêu cầu tư vấn."
            });
        }

        if (item.Status != "New")
        {
            return BadRequest(new
            {
                success = false,
                message = "Chỉ yêu cầu đang chờ xử lý mới có thể chuyển sang đã liên hệ."
            });
        }

        item.Status = "Contacted";
        item.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Đã cập nhật trạng thái liên hệ khách hàng.",
            status = item.Status
        });
    }

    // Nhân viên ghi nhận khách từ chối.
    // PUT: api/consultations/1/decline
    [HttpPut("{id:int}/decline")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> Decline(
        int id,
        [FromBody] ConsultationNoteRequest? request)
    {
        var item = await _context.ConsultationRequests
            .FirstOrDefaultAsync(x => x.ConsultationRequestId == id);

        if (item == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy yêu cầu tư vấn."
            });
        }

        if (item.Status != "New" && item.Status != "Contacted")
        {
            return BadRequest(new
            {
                success = false,
                message = "Không thể từ chối yêu cầu ở trạng thái hiện tại."
            });
        }

        if (request?.Note?.Length > 1000)
        {
            return BadRequest(new
            {
                success = false,
                message = "Ghi chú không được vượt quá 1000 ký tự."
            });
        }

        item.Status = "Declined";
        item.AdminNote = string.IsNullOrWhiteSpace(request?.Note)
            ? "Khách hàng từ chối đăng ký dịch vụ."
            : request.Note.Trim();

        item.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Đã ghi nhận khách hàng từ chối.",
            status = item.Status
        });
    }

    // Nhân viên đăng ký dịch vụ cho khách từ yêu cầu tư vấn.
    // POST: api/consultations/1/register
    [HttpPost("{id:int}/register")]
    [Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
    public async Task<IActionResult> RegisterForCustomer(
     int id,
     [FromBody] RegisterConsultationRequestDto request)
    {
        var item = await _context.ConsultationRequests
            .FirstOrDefaultAsync(x => x.ConsultationRequestId == id);

        if (item == null)
        {
            return NotFound(new
            {
                success = false,
                message = "Không tìm thấy yêu cầu tư vấn."
            });
        }

        if (item.Status != "New" && item.Status != "Contacted")
        {
            return BadRequest(new
            {
                success = false,
                message = "Yêu cầu này đã được xử lý hoặc không thể đăng ký."
            });
        }

        if (!item.ServiceId.HasValue)
        {
            return BadRequest(new
            {
                success = false,
                message = "Yêu cầu tư vấn chưa có thông tin dịch vụ."
            });
        }

        // Nếu nhân viên không thay đổi thì giữ lựa chọn ban đầu của khách.
        // Nếu nhân viên đã thống nhất lựa chọn mới thì dùng lựa chọn mới.
        var selectedPackageId =
            request.ServicePackageId ?? item.ServicePackageId;

        var selectedDurationMonths =
            request.DurationMonths ?? item.DurationMonths;

        // Kiểm tra gói có thuộc dịch vụ và đang hoạt động.
        if (selectedPackageId.HasValue)
        {
            var packageExists = await _context.ServicePackages
                .AsNoTracking()
                .AnyAsync(x =>
                    x.ServicePackageId == selectedPackageId.Value &&
                    x.ServiceId == item.ServiceId.Value &&
                    x.IsActive);

            if (!packageExists)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Gói dịch vụ không hợp lệ hoặc đã ngừng hoạt động."
                });
            }
        }
        else if (selectedDurationMonths.HasValue)
        {
            return BadRequest(new
            {
                success = false,
                message = "Vui lòng chọn gói cước trước khi chọn thời hạn."
            });
        }

        if (selectedPackageId.HasValue)
        {
            if (!selectedDurationMonths.HasValue)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Vui lòng chọn thời hạn đăng ký."
                });
            }

            var durationExists = await _context.ServicePackageDurationOptions
                .AsNoTracking()
                .AnyAsync(x =>
                    x.ServicePackageId == selectedPackageId.Value &&
                    x.DurationMonths == selectedDurationMonths.Value &&
                    x.IsActive);

            if (!durationExists)
            {
                return BadRequest(new
                {
                    success = false,
                    message = "Thời hạn của gói cước không hợp lệ hoặc đã ngừng áp dụng."
                });
            }
        }

        await using var transaction =
            await _context.Database.BeginTransactionAsync();

        try
        {
            var now = DateTime.UtcNow;

            // Chỉ một nhân viên được phép xử lý yêu cầu này.
            // Cập nhật có điều kiện giúp chống tạo đăng ký trùng
            // khi hai nhân viên cùng bấm nút đăng ký.
            var claimed = await _context.ConsultationRequests
                .Where(x =>
                    x.ConsultationRequestId == id &&
                    (x.Status == "New" || x.Status == "Contacted"))
                .ExecuteUpdateAsync(setters => setters
                    .SetProperty(x => x.Status, "Registered")
                    .SetProperty(x => x.UpdatedAt, now));

            if (claimed == 0)
            {
                await transaction.RollbackAsync();

                return Conflict(new
                {
                    success = false,
                    message = "Yêu cầu tư vấn đã được nhân viên khác xử lý."
                });
            }

            // Đồng bộ entity đang được EF theo dõi.
            item.Status = "Registered";
            item.UpdatedAt = now;

            // Tạo hồ sơ đăng ký dịch vụ.
            var registrationId =
                await _registrationService.CreateRegistrationAsync(
                  new CreateRegistrationRequestDto
                  {
                      FullName = item.FullName,
                      PhoneNumber = item.PhoneNumber,
                      ServiceId = item.ServiceId.Value,
                      ServicePackageId = selectedPackageId,

                      DurationMonths = selectedDurationMonths
                  });

            // Lấy hồ sơ và lịch sử vừa tạo.
            var registration = await _context.RegistrationRequests
                .Include(x => x.Histories)
                .FirstOrDefaultAsync(x =>
                    x.RegistrationRequestId == registrationId);

            if (registration == null)
            {
                throw new InvalidOperationException(
                    "Không tìm thấy hồ sơ đăng ký vừa tạo.");
            }

            // Lấy tên đầy đủ nhân viên từ JWT claim.
            var changedBy =
                User.FindFirst("fullName")?.Value ??
                User.Identity?.Name ??
                "Nhân viên";
            // Lưu lựa chọn cuối cùng sau khi nhân viên thống nhất với khách.
            // Không ghi đè lựa chọn ban đầu.
            item.FinalServicePackageId = selectedPackageId;
            item.FinalDurationMonths = selectedDurationMonths;
            item.AgreedByName = changedBy;
            item.AgreedAt = now;
            // Sửa lịch sử ban đầu để phản ánh đúng nguồn tạo hồ sơ.
            var submittedHistory = registration.Histories
                .Where(x =>
                    x.NewStatus == RegistrationStatus.Submitted)
                .OrderBy(x => x.ChangedAt)
                .FirstOrDefault();

            if (submittedHistory != null)
            {
                submittedHistory.Note =
                    "Nhân viên tạo hồ sơ đăng ký từ yêu cầu tư vấn.";

                submittedHistory.ChangedByName = changedBy;
            }

            // Hoàn tất đăng ký ngay khi nhân viên bấm đăng ký.
            registration.Status = RegistrationStatus.Completed;
            registration.UpdatedAt = now;

            registration.Histories.Add(new RegistrationHistory
            {
                PreviousStatus = RegistrationStatus.Submitted,
                NewStatus = RegistrationStatus.Completed,
                Note = "Nhân viên xác nhận đăng ký dịch vụ thành công từ yêu cầu tư vấn.",
                ChangedByName = changedBy,
                ChangedAt = now
            });

            // Cập nhật ghi chú yêu cầu tư vấn.
            item.AdminNote =
                "Đã tạo và hoàn tất hồ sơ đăng ký dịch vụ cho khách.";

            item.UpdatedAt = now;

            await _context.SaveChangesAsync();

            // Lấy mã đăng ký để trả về giao diện.
            var registrationCode = registration.RequestCode;

            await transaction.CommitAsync();

            return Ok(new
            {
                success = true,
                message = "Đã đăng ký dịch vụ thành công.",
                consultationRequestId = item.ConsultationRequestId,
                consultationStatus = item.Status,
                registrationRequestId = registrationId,
                registrationCode,
                registrationStatus = registration.Status.ToString(),
                changedBy,
                completedAt = now
            });
        }
        catch (InvalidOperationException ex)
        {
            await transaction.RollbackAsync();

            return BadRequest(new
            {
                success = false,
                message = ex.Message
            });
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }
    }

    private static bool IsValidStatus(string status)
    {
        return status is "New"
            or "Contacted"
            or "Registered"
            or "Declined";
    }

    private static string GenerateRequestCode()
    {
        return $"TV-{DateTime.UtcNow:yyyyMMdd}-{Guid.NewGuid():N}"[..23]
            .ToUpperInvariant();
    }
}

public class ConsultationNoteRequest
{
    public string? Note { get; set; }
}
