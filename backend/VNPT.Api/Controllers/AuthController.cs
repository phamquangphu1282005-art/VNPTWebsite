
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using VNPT.Api.Models.Auth;
using VNPT.Domain.Entities.Identity;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly ApplicationDbContext _db;
    private readonly IConfiguration _configuration;

    public AuthController(
        ApplicationDbContext db,
        IConfiguration configuration)
    {
        _db = db;
        _configuration = configuration;
    }

    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login(
        [FromBody] LoginRequestDto request)
    {
        var username = request.Username.Trim();

        var staff = await _db.StaffAccounts
            .Include(x => x.Role)
            .FirstOrDefaultAsync(x => x.Username == username);

        if (staff == null ||
            !staff.IsActive ||
            staff.Role == null ||
            !staff.Role.IsActive)
        {
            return Unauthorized(new
            {
                message = "Tên đăng nhập hoặc mật khẩu không chính xác."
            });
        }

        var passwordHasher = new PasswordHasher<StaffAccount>();

        var verification = passwordHasher.VerifyHashedPassword(
            staff,
            staff.PasswordHash,
            request.Password);

        if (verification == PasswordVerificationResult.Failed)
        {
            return Unauthorized(new
            {
                message = "Tên đăng nhập hoặc mật khẩu không chính xác."
            });
        }

        if (verification == PasswordVerificationResult.SuccessRehashNeeded)
        {
            staff.PasswordHash = passwordHasher.HashPassword(
                staff,
                request.Password);
        }

        staff.LastLoginAt = DateTime.UtcNow;
        staff.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var accessToken = CreateAccessToken(staff);

        return Ok(new
        {
            accessToken,
            tokenType = "Bearer",
            expiresAt = DateTime.UtcNow.AddHours(8),
            staff = new
            {
                staff.StaffAccountId,
                staff.Username,
                staff.FullName,
                staff.Email,
                staff.Role.RoleCode,
                staff.Role.RoleName,
                staff.MustChangePassword
            }
        });
    }

    [Authorize]
    [HttpGet("me")]
    public async Task<IActionResult> GetCurrentAccount()
    {
        var accountIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(accountIdValue, out var accountId))
        {
            return Unauthorized(new
            {
                message = "Phiên đăng nhập không hợp lệ."
            });
        }

        var staff = await _db.StaffAccounts
            .Include(x => x.Role)
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.StaffAccountId == accountId &&
                x.IsActive &&
                x.Role != null &&
                x.Role.IsActive);

        if (staff == null)
        {
            return Unauthorized(new
            {
                message = "Tài khoản không tồn tại hoặc đã bị khóa."
            });
        }

        return Ok(new
        {
            staff = new
            {
                staff.StaffAccountId,
                staff.Username,
                staff.FullName,
                staff.Email,
                staff.PhoneNumber,
                staff.Role.RoleCode,
                staff.Role.RoleName,
                staff.IsActive,
                staff.MustChangePassword,
                staff.CreatedAt,
                staff.LastLoginAt
            }
        });
    }

    [Authorize]
    [HttpPost("change-password")]
    public async Task<IActionResult> ChangePassword(
        [FromBody] ChangePasswordRequestDto request)
    {
        var accountIdValue = User.FindFirstValue(
            ClaimTypes.NameIdentifier);

        if (!int.TryParse(accountIdValue, out var accountId))
        {
            return Unauthorized(new
            {
                message = "Phiên đăng nhập không hợp lệ."
            });
        }

        if (request.NewPassword != request.ConfirmPassword)
        {
            return BadRequest(new
            {
                message = "Mật khẩu xác nhận không khớp."
            });
        }

        if (request.NewPassword.Length < 12)
        {
            return BadRequest(new
            {
                message = "Mật khẩu mới phải có ít nhất 12 ký tự."
            });
        }

        if (request.NewPassword == request.CurrentPassword)
        {
            return BadRequest(new
            {
                message = "Mật khẩu mới phải khác mật khẩu hiện tại."
            });
        }

        var staff = await _db.StaffAccounts
     .Include(x => x.Role)
     .FirstOrDefaultAsync(x =>
         x.StaffAccountId == accountId &&
         x.IsActive &&
         x.Role != null &&
         x.Role.IsActive);

        if (staff == null)
        {
            return Unauthorized(new
            {
                message = "Tài khoản không tồn tại hoặc đã bị khóa."
            });
        }

        var passwordHasher = new PasswordHasher<StaffAccount>();

        var verification = passwordHasher.VerifyHashedPassword(
            staff,
            staff.PasswordHash,
            request.CurrentPassword);

        if (verification == PasswordVerificationResult.Failed)
        {
            return BadRequest(new
            {
                message = "Mật khẩu hiện tại không chính xác."
            });
        }

        staff.PasswordHash = passwordHasher.HashPassword(
            staff,
            request.NewPassword);

        staff.MustChangePassword = false;
        staff.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();

        var newAccessToken = CreateAccessToken(staff);

        return Ok(new
        {
            success = true,
            message = "Đổi mật khẩu thành công.",
            mustChangePassword = false,
            accessToken = newAccessToken
        });
    }

    private string CreateAccessToken(StaffAccount staff)
    {
        var jwtKey = _configuration["Jwt:Key"];
        var issuer = _configuration["Jwt:Issuer"];
        var audience = _configuration["Jwt:Audience"];

        if (string.IsNullOrWhiteSpace(jwtKey) ||
            string.IsNullOrWhiteSpace(issuer) ||
            string.IsNullOrWhiteSpace(audience))
        {
            throw new InvalidOperationException(
                "JWT configuration is missing.");
        }

        var claims = new List<Claim>
        {
            new(
                ClaimTypes.NameIdentifier,
                staff.StaffAccountId.ToString()),

            new(ClaimTypes.Name, staff.Username),

            new(ClaimTypes.Role, staff.Role!.RoleCode),

            new("fullName", staff.FullName),

            new(
                "mustChangePassword",
                staff.MustChangePassword.ToString().ToLowerInvariant())
        };

        var securityKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(jwtKey));

        var credentials = new SigningCredentials(
            securityKey,
            SecurityAlgorithms.HmacSha256);

        var expiresAt = DateTime.UtcNow.AddHours(8);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt,
            signingCredentials: credentials);

        return new JwtSecurityTokenHandler().WriteToken(token);
    }
}

public class ChangePasswordRequestDto
{
    [Required]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required]
    [MinLength(12)]
    [MaxLength(100)]
    public string NewPassword { get; set; } = string.Empty;

    [Required]
    public string ConfirmPassword { get; set; } = string.Empty;
}

