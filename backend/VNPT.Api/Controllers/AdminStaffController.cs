
using System.Security.Cryptography;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Entities.Employees;
using VNPT.Domain.Entities.Identity;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/staff")]
[Authorize(Roles = "ADMIN")]
public class AdminStaffController : ControllerBase
{
    private static readonly string[] AllowedRoleCodes =
 {
    "ADMIN",
    "MANAGER",
    "EMPLOYEE"
};

    private readonly ApplicationDbContext _db;

    public AdminStaffController(ApplicationDbContext db)
    {
        _db = db;
    }

    // GET: api/admin/staff?keyword=&roleCode=&isActive=&page=1&pageSize=10
    [HttpGet]
    public async Task<IActionResult> GetStaff(
        [FromQuery] string? keyword,
        [FromQuery] string? roleCode,
        [FromQuery] bool? isActive,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = _db.StaffAccounts
            .AsNoTracking()
            .Include(x => x.Role)
            .Include(x => x.Employee)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.Username.Contains(term) ||
                x.FullName.Contains(term) ||
                x.Email.Contains(term) ||
                x.PhoneNumber.Contains(term) ||
                (x.Employee != null &&
                 x.Employee.EmployeeCode.Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(roleCode))
        {
            var code = roleCode.Trim().ToUpperInvariant();
            query = query.Where(x => x.Role.RoleCode == code);
        }

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderBy(x => x.FullName)
            .ThenBy(x => x.Username)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.StaffAccountId,
                x.Username,
                x.FullName,
                x.Email,
                x.PhoneNumber,
                x.RoleId,
                RoleCode = x.Role.RoleCode,
                RoleName = x.Role.RoleName,
                x.IsActive,
                x.MustChangePassword,
                x.CreatedAt,
                x.LastLoginAt,
                EmployeeId = x.Employee == null
                    ? (int?)null
                    : x.Employee.EmployeeId,
                EmployeeCode = x.Employee == null
                    ? null
                    : x.Employee.EmployeeCode,
                EmployeeAddress = x.Employee == null
                    ? null
                    : x.Employee.Address,
                HireDate = x.Employee == null
                    ? (DateTime?)null
                    : x.Employee.HireDate
            })
            .ToListAsync();

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(
                totalCount / (double)pageSize)
        });
    }

    // GET: api/admin/staff/roles
    [HttpGet("roles")]
    public async Task<IActionResult> GetRoles()
    {
        var roles = await _db.Roles
            .AsNoTracking()
            .Where(x =>
                x.IsActive &&
                AllowedRoleCodes.Contains(x.RoleCode))
            .OrderBy(x => x.RoleId)
            .Select(x => new
            {
                x.RoleId,
                x.RoleCode,
                x.RoleName,
                x.Description
            })
            .ToListAsync();

        return Ok(roles);
    }

    // GET: api/admin/staff/5
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetStaffDetail(int id)
    {
        var staff = await _db.StaffAccounts
            .AsNoTracking()
            .Include(x => x.Role)
            .Include(x => x.Employee)
            .FirstOrDefaultAsync(x => x.StaffAccountId == id);

        if (staff == null)
            return NotFound(new { message = "Không tìm thấy nhân viên." });

        return Ok(new
        {
            staff.StaffAccountId,
            staff.Username,
            staff.FullName,
            staff.Email,
            staff.PhoneNumber,
            staff.RoleId,
            staff.Role.RoleCode,
            staff.Role.RoleName,
            staff.IsActive,
            staff.MustChangePassword,
            staff.CreatedAt,
            staff.UpdatedAt,
            staff.LastLoginAt,
            Employee = staff.Employee == null
                ? null
                : new
                {
                    staff.Employee.EmployeeId,
                    staff.Employee.EmployeeCode,
                    staff.Employee.Address,
                    staff.Employee.HireDate,
                    staff.Employee.IsActive
                }
        });
    }

    // POST: api/admin/staff
    [HttpPost]
    public async Task<IActionResult> CreateStaff(
        [FromBody] CreateStaffRequest request)
    {
        var validation = ValidateStaff(
            request.Username,
            request.FullName,
            request.Email,
            request.PhoneNumber,
            request.Address);

        if (validation != null)
            return BadRequest(new { message = validation });

        if (request.RoleId <= 0)
            return BadRequest(new { message = "Vui lòng chọn chức vụ." });

        var username = request.Username.Trim();

        if (await _db.StaffAccounts.AnyAsync(
            x => x.Username == username))
        {
            return Conflict(new
            {
                message = "Tên đăng nhập đã tồn tại."
            });
        }

        var role = await _db.Roles.FirstOrDefaultAsync(x =>
            x.RoleId == request.RoleId &&
            x.IsActive &&
            AllowedRoleCodes.Contains(x.RoleCode));

        if (role == null)
            return BadRequest(new { message = "Chức vụ không hợp lệ hoặc đã ngừng hoạt động." });

        var now = DateTime.UtcNow;
        var email = request.Email.Trim();
        var phone = request.PhoneNumber.Trim();
        var fullName = request.FullName.Trim();

        var staff = new StaffAccount
        {
            Username = username,
            FullName = fullName,
            Email = email,
            PhoneNumber = phone,
            RoleId = role.RoleId,
            IsActive = true,
            MustChangePassword = true,
            CreatedAt = now
        };

        // Mật khẩu tạm chỉ được hiển thị một lần trong kết quả tạo tài khoản.
        var temporaryPassword = GenerateTemporaryPassword();

        var hasher = new PasswordHasher<StaffAccount>();
        staff.PasswordHash = hasher.HashPassword(
            staff,
            temporaryPassword);

        var employee = new Employee
        {
            EmployeeCode = GenerateEmployeeCode(),
            FullName = fullName,
            Email = string.IsNullOrWhiteSpace(email) ? null : email,
            PhoneNumber = string.IsNullOrWhiteSpace(phone) ? null : phone,
            Address = Clean(request.Address),
            HireDate = request.HireDate?.Date ?? DateTime.UtcNow.Date,
            IsActive = true,
            CreatedAt = now,
            StaffAccount = staff
        };

        await using var transaction =
            await _db.Database.BeginTransactionAsync();

        try
        {
            _db.StaffAccounts.Add(staff);
            _db.Employees.Add(employee);

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch
        {
            await transaction.RollbackAsync();
            throw;
        }

        return CreatedAtAction(
            nameof(GetStaffDetail),
            new { id = staff.StaffAccountId },
            new
            {
                success = true,
                message = "Tạo tài khoản nhân viên thành công.",
                staffAccountId = staff.StaffAccountId,
                employeeCode = employee.EmployeeCode,
                username = staff.Username,
                temporaryPassword,
                mustChangePassword = true
            });
    }

    // PUT: api/admin/staff/5
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateStaff(
        int id,
        [FromBody] UpdateStaffRequest request)
    {
        var validation = ValidateStaff(
            request.Username,
            request.FullName,
            request.Email,
            request.PhoneNumber,
            request.Address);

        if (validation != null)
            return BadRequest(new { message = validation });

        if (request.RoleId <= 0)
            return BadRequest(new { message = "Vui lòng chọn chức vụ." });

        var staff = await _db.StaffAccounts
            .Include(x => x.Employee)
            .FirstOrDefaultAsync(x => x.StaffAccountId == id);

        if (staff == null)
            return NotFound(new { message = "Không tìm thấy nhân viên." });

        var username = request.Username.Trim();

        if (await _db.StaffAccounts.AnyAsync(x =>
            x.StaffAccountId != id &&
            x.Username == username))
        {
            return Conflict(new
            {
                message = "Tên đăng nhập đã được tài khoản khác sử dụng."
            });
        }

        var role = await _db.Roles.FirstOrDefaultAsync(x =>
            x.RoleId == request.RoleId &&
            x.IsActive &&
            AllowedRoleCodes.Contains(x.RoleCode));

        if (role == null)
            return BadRequest(new { message = "Chức vụ không hợp lệ hoặc đã ngừng hoạt động." });

        var fullName = request.FullName.Trim();
        var email = request.Email.Trim();
        var phone = request.PhoneNumber.Trim();

        staff.Username = username;
        staff.FullName = fullName;
        staff.Email = email;
        staff.PhoneNumber = phone;
        staff.RoleId = role.RoleId;
        staff.UpdatedAt = DateTime.UtcNow;

        if (staff.Employee != null)
        {
            staff.Employee.FullName = fullName;
            staff.Employee.Email = Clean(email);
            staff.Employee.PhoneNumber = Clean(phone);
            staff.Employee.Address = Clean(request.Address);
            staff.Employee.UpdatedAt = DateTime.UtcNow;

            if (request.HireDate.HasValue)
                staff.Employee.HireDate = request.HireDate.Value.Date;
        }

        await _db.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Cập nhật thông tin nhân viên thành công."
        });
    }

    // PATCH: api/admin/staff/5/status
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateStaffStatus(
        int id,
        [FromBody] UpdateStaffStatusRequest request)
    {
        var staff = await _db.StaffAccounts
            .Include(x => x.Employee)
            .Include(x => x.Role)
            .FirstOrDefaultAsync(x => x.StaffAccountId == id);

        if (staff == null)
            return NotFound(new { message = "Không tìm thấy nhân viên." });

        var currentIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (int.TryParse(currentIdValue, out var currentId) &&
            currentId == id &&
            !request.IsActive)
        {
            return BadRequest(new
            {
                message = "Bạn không thể tự khóa tài khoản đang đăng nhập."
            });
        }

        if (!request.IsActive &&
            staff.Role.RoleCode == "ADMIN")
        {
            var activeAdminCount = await _db.StaffAccounts
                .CountAsync(x =>
                    x.IsActive &&
                    x.Role.RoleCode == "ADMIN");

            if (activeAdminCount <= 1)
            {
                return BadRequest(new
                {
                    message = "Không thể khóa tài khoản ADMIN hoạt động cuối cùng."
                });
            }
        }

        staff.IsActive = request.IsActive;
        staff.UpdatedAt = DateTime.UtcNow;

        if (staff.Employee != null)
        {
            staff.Employee.IsActive = request.IsActive;
            staff.Employee.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = request.IsActive
                ? "Đã mở khóa tài khoản nhân viên."
                : "Đã khóa tài khoản nhân viên."
        });
    }

    // POST: api/admin/staff/5/reset-password
    [HttpPost("{id:int}/reset-password")]
    public async Task<IActionResult> ResetPassword(int id)
    {
        var staff = await _db.StaffAccounts
            .FirstOrDefaultAsync(x => x.StaffAccountId == id);

        if (staff == null)
            return NotFound(new { message = "Không tìm thấy tài khoản." });

        var temporaryPassword = GenerateTemporaryPassword();

        var hasher = new PasswordHasher<StaffAccount>();
        staff.PasswordHash = hasher.HashPassword(
            staff,
            temporaryPassword);

        staff.MustChangePassword = true;
        staff.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Đã cấp mật khẩu tạm thời. Hãy gửi mật khẩu này cho nhân viên qua kênh an toàn.",
            username = staff.Username,
            temporaryPassword,
            mustChangePassword = true
        });
    }

    private static string? ValidateStaff(
        string? username,
        string? fullName,
        string? email,
        string? phoneNumber,
        string? address)
    {
        if (string.IsNullOrWhiteSpace(username) ||
            username.Trim().Length > 100)
            return "Tên đăng nhập bắt buộc và không quá 100 ký tự.";

        if (string.IsNullOrWhiteSpace(fullName) ||
            fullName.Trim().Length > 150)
            return "Họ tên bắt buộc và không quá 150 ký tự.";

        if (email?.Trim().Length > 150)
            return "Email không được quá 150 ký tự.";

        if (phoneNumber?.Trim().Length > 20)
            return "Số điện thoại không được quá 20 ký tự.";

        if (address?.Trim().Length > 300)
            return "Địa chỉ không được quá 300 ký tự.";

        return null;
    }

    private static string GenerateEmployeeCode()
    {
        return "NV" + Guid.NewGuid().ToString("N")[..12].ToUpperInvariant();
    }

    private static string GenerateTemporaryPassword()
    {
        const string alphabet =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%";

        return RandomNumberGenerator.GetString(alphabet, 16);
    }

    private static string? Clean(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim();
    }
}

public class CreateStaffRequest
{
    public string Username { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string? Address { get; set; }
    public int RoleId { get; set; }
    public DateTime? HireDate { get; set; }
}

public class UpdateStaffRequest : CreateStaffRequest
{
}

public class UpdateStaffStatusRequest
{
    public bool IsActive { get; set; }
}
