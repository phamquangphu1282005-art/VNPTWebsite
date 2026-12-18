
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Entities.Identity;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Services;

public static class DatabaseInitializer
{
    public static async Task InitializeAsync(IServiceProvider services)
    {
        using var scope = services.CreateScope();

        var db = scope.ServiceProvider
            .GetRequiredService<ApplicationDbContext>();

        var configuration = scope.ServiceProvider
            .GetRequiredService<IConfiguration>();

        if (!configuration.GetValue<bool>("BootstrapAdmin:Enabled"))
            return;

        var username = configuration["BootstrapAdmin:Username"];
        var password = configuration["BootstrapAdmin:Password"];

        if (string.IsNullOrWhiteSpace(username) ||
            string.IsNullOrWhiteSpace(password) ||
            password.Length < 12)
        {
            throw new InvalidOperationException(
                "BootstrapAdmin chua duoc cau hinh mat khau hop le.");
        }

        if (!await db.Database.CanConnectAsync())
        {
            throw new InvalidOperationException(
                "Khong the ket noi database.");
        }

        // Khởi tạo các chức vụ mặc định nếu chưa tồn tại.
        var defaultRoles = new[]
        {
            new Role
            {
                RoleCode = "ADMIN",
                RoleName = "Quản trị viên",
                Description = "Quản trị toàn bộ hệ thống",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            },
            new Role
            {
                RoleCode = "MANAGER",
                RoleName = "Quản lý",
                Description = "Quản lý hoạt động và theo dõi báo cáo",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            },
            new Role
            {
                RoleCode = "EMPLOYEE",
                RoleName = "Nhân viên",
                Description = "Tiếp nhận, tư vấn và xử lý đăng ký dịch vụ",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            },
            new Role
            {
                RoleCode = "TECHNICIAN",
                RoleName = "Kỹ thuật viên",
                Description = "Thực hiện công việc kỹ thuật và lắp đặt",
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            }
        };

        var existingRoleCodes = await db.Roles
            .Select(x => x.RoleCode)
            .ToListAsync();

        var existingRoleSet = existingRoleCodes
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        foreach (var role in defaultRoles)
        {
            if (!existingRoleSet.Contains(role.RoleCode))
            {
                db.Roles.Add(role);
            }
        }

        await db.SaveChangesAsync();

        // Lấy lại chức vụ ADMIN để tạo tài khoản quản trị mặc định.
        var adminRole = await db.Roles
            .FirstOrDefaultAsync(x => x.RoleCode == "ADMIN");

        if (adminRole == null)
        {
            throw new InvalidOperationException(
                "Khong tim thay chuc vu ADMIN trong database.");
        }

        var hasher = new PasswordHasher<StaffAccount>();

        var existingAdmin = await db.StaffAccounts
            .FirstOrDefaultAsync(x => x.Username == username);

        if (existingAdmin != null)
        {
            if (configuration.GetValue<bool>(
                "BootstrapAdmin:ResetPassword"))
            {
                existingAdmin.PasswordHash = hasher.HashPassword(
                    existingAdmin,
                    password);

                existingAdmin.UpdatedAt = DateTime.UtcNow;

                await db.SaveChangesAsync();
            }

            return;
        }

        var admin = new StaffAccount
        {
            Username = username,
            FullName = configuration["BootstrapAdmin:FullName"]
                ?? "Quản trị viên",
            Email = configuration["BootstrapAdmin:Email"]
                ?? string.Empty,
            PhoneNumber = configuration["BootstrapAdmin:PhoneNumber"]
                ?? string.Empty,
            RoleId = adminRole.RoleId,
            IsActive = true,
            MustChangePassword = false,
            CreatedAt = DateTime.UtcNow
        };

        admin.PasswordHash = hasher.HashPassword(admin, password);

        db.StaffAccounts.Add(admin);

        await db.SaveChangesAsync();
    }
}
