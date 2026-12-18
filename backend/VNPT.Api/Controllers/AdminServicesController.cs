
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Entities.Services;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/services")]
[Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
public class AdminServicesController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminServicesController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/admin/services?keyword=
    [HttpGet]
    public async Task<IActionResult> GetServices(
        [FromQuery] string? keyword)
    {
        var query = _context.Services
            .AsNoTracking()
            .Include(x => x.Packages)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.ServiceCode.Contains(term) ||
                x.ServiceName.Contains(term));
        }

        var items = await query
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.ServiceName)
            .Select(x => new
            {
                x.ServiceId,
                x.ServiceCode,
                x.ServiceName,
                x.Slug,
                x.ShortDescription,
                x.Description,
                x.ThumbnailUrl,
                x.IsActive,
                x.DisplayOrder,
                x.CreatedAt,
                x.UpdatedAt,
                Packages = x.Packages
                    .OrderBy(p => p.DisplayOrder)
                    .ThenBy(p => p.PackageName)
                    .Select(p => new
                    {
                        p.ServicePackageId,
                        p.ServiceId,
                        p.PackageCode,
                        p.PackageName,
                        p.Description,
                        p.ThumbnailUrl,
                        p.Price,
                        p.BillingCycle,
                        p.SpeedDescription,
                        p.ContractDurationMonths,
                        p.IsActive,
                        p.DisplayOrder,
                        p.CreatedAt,
                        p.UpdatedAt,

                        DurationOptions = p.DurationOptions
    .OrderBy(d => d.DisplayOrder)
    .ThenBy(d => d.DurationMonths)
    .Select(d => new
    {
        d.ServicePackageDurationOptionId,
        d.DurationMonths,
        d.Price,
        d.IsActive,
        d.DisplayOrder
    })
    .ToList()
                    })
                    .ToList()
            })
            .ToListAsync();

        return Ok(items);
    }

    // GET: api/admin/services/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetService(int id)
    {
        var service = await _context.Services
            .AsNoTracking()
            .Include(x => x.Packages)
            .FirstOrDefaultAsync(x => x.ServiceId == id);

        if (service == null)
        {
            return NotFound(new
            {
                success = false,
                message = "KhÃ´ng tÃ¬m tháº¥y dá»‹ch vá»¥."
            });
        }

        return Ok(service);
    }

    // POST: api/admin/services
    [Authorize(Roles = "ADMIN")]
    [HttpPost]
    public async Task<IActionResult> CreateService(
        [FromBody] SaveServiceRequest request)
    {
        var validation = ValidateService(request);

        if (validation != null)
            return BadRequest(new { success = false, message = validation });

        var code = request.ServiceCode.Trim();
        var slug = request.Slug.Trim();

        if (await _context.Services.AnyAsync(x =>
            x.ServiceCode == code))
        {
            return Conflict(new
            {
                success = false,
                message = "MÃ£ dá»‹ch vá»¥ Ä‘Ã£ tá»“n táº¡i."
            });
        }

        if (await _context.Services.AnyAsync(x =>
            x.Slug == slug))
        {
            return Conflict(new
            {
                success = false,
                message = "ÄÆ°á»ng dáº«n (Slug) Ä‘Ã£ tá»“n táº¡i."
            });
        }

        var now = DateTime.UtcNow;

        var service = new Service
        {
            ServiceCode = code,
            ServiceName = request.ServiceName.Trim(),
            Slug = slug,
            ShortDescription = Clean(request.ShortDescription),
            Description = Clean(request.Description),
            ThumbnailUrl = Clean(request.ThumbnailUrl),
            IsActive = request.IsActive,
            DisplayOrder = request.DisplayOrder,
            CreatedAt = now
        };

        _context.Services.Add(service);
        await _context.SaveChangesAsync();

        return CreatedAtAction(
            nameof(GetService),
            new { id = service.ServiceId },
            new
            {
                success = true,
                message = "ThÃªm dá»‹ch vá»¥ thÃ nh cÃ´ng.",
                serviceId = service.ServiceId
            });
    }

    // PUT: api/admin/services/1
    [Authorize(Roles = "ADMIN")]
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateService(
        int id,
        [FromBody] SaveServiceRequest request)
    {
        var validation = ValidateService(request);

        if (validation != null)
            return BadRequest(new { success = false, message = validation });

        var service = await _context.Services
            .FirstOrDefaultAsync(x => x.ServiceId == id);

        if (service == null)
        {
            return NotFound(new
            {
                success = false,
                message = "KhÃ´ng tÃ¬m tháº¥y dá»‹ch vá»¥."
            });
        }

        var code = request.ServiceCode.Trim();
        var slug = request.Slug.Trim();

        if (await _context.Services.AnyAsync(x =>
            x.ServiceId != id && x.ServiceCode == code))
        {
            return Conflict(new
            {
                success = false,
                message = "MÃ£ dá»‹ch vá»¥ Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng."
            });
        }

        if (await _context.Services.AnyAsync(x =>
            x.ServiceId != id && x.Slug == slug))
        {
            return Conflict(new
            {
                success = false,
                message = "ÄÆ°á»ng dáº«n (Slug) Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng."
            });
        }

        service.ServiceCode = code;
        service.ServiceName = request.ServiceName.Trim();
        service.Slug = slug;
        service.ShortDescription = Clean(request.ShortDescription);
        service.Description = Clean(request.Description);
        service.ThumbnailUrl = Clean(request.ThumbnailUrl);
        service.IsActive = request.IsActive;
        service.DisplayOrder = request.DisplayOrder;
        service.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Cáº­p nháº­t dá»‹ch vá»¥ thÃ nh cÃ´ng."
        });
    }

    // PATCH: api/admin/services/1/status
    [Authorize(Roles = "ADMIN")]
    [HttpPatch("{id:int}/status")]
    public async Task<IActionResult> UpdateServiceStatus(
        int id,
        [FromBody] UpdateActiveStatusRequest request)
    {
        var service = await _context.Services
            .FirstOrDefaultAsync(x => x.ServiceId == id);

        if (service == null)
            return NotFound(new { message = "KhÃ´ng tÃ¬m tháº¥y dá»‹ch vá»¥." });

        service.IsActive = request.IsActive;
        service.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = request.IsActive
                ? "ÄÃ£ má»Ÿ kinh doanh dá»‹ch vá»¥."
                : "ÄÃ£ ngá»«ng kinh doanh dá»‹ch vá»¥."
        });
    }

    // POST: api/admin/services/1/packages
    [Authorize(Roles = "ADMIN")]
    [HttpPost("{serviceId:int}/packages")]
    public async Task<IActionResult> CreatePackage(
        int serviceId,
        [FromBody] SaveServicePackageRequest request)
    {
        var validation = ValidatePackage(request);

        if (validation != null)
            return BadRequest(new { success = false, message = validation });

        var serviceExists = await _context.Services
            .AnyAsync(x => x.ServiceId == serviceId);

        if (!serviceExists)
        {
            return NotFound(new
            {
                success = false,
                message = "Dá»‹ch vá»¥ khÃ´ng tá»“n táº¡i."
            });
        }

        var code = request.PackageCode.Trim();

        if (await _context.ServicePackages.AnyAsync(x =>
            x.PackageCode == code))
        {
            return Conflict(new
            {
                success = false,
                message = "MÃ£ gÃ³i cÆ°á»›c Ä‘Ã£ tá»“n táº¡i."
            });
        }

        var now = DateTime.UtcNow;
        var package = new ServicePackage
        {
            ServiceId = serviceId,
            PackageCode = code,
            PackageName = request.PackageName.Trim(),
            Description = Clean(request.Description),
            ThumbnailUrl = Clean(request.ThumbnailUrl),
            Price = request.Price,
            BillingCycle = request.BillingCycle.Trim(),
            SpeedDescription = Clean(request.SpeedDescription),
            ContractDurationMonths = request.ContractDurationMonths,
            IsActive = request.IsActive,
            DisplayOrder = request.DisplayOrder,
            CreatedAt = now,

            DurationOptions = request.DurationOptions
                .Select((option, index) => new ServicePackageDurationOption
                {
                    DurationMonths = option.DurationMonths,
                    Price = option.Price,
                    IsActive = option.IsActive,
                    DisplayOrder = option.DisplayOrder,
                    CreatedAt = now
                })
                .ToList()
        };

        _context.ServicePackages.Add(package);
        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "ThÃªm gÃ³i cÆ°á»›c thÃ nh cÃ´ng.",
            servicePackageId = package.ServicePackageId
        });
    }

    // PUT: api/admin/services/packages/1
    [Authorize(Roles = "ADMIN")]
    [HttpPut("packages/{packageId:int}")]
    public async Task<IActionResult> UpdatePackage(
        int packageId,
        [FromBody] SaveServicePackageRequest request)
    {
        var validation = ValidatePackage(request);

        if (validation != null)
            return BadRequest(new { success = false, message = validation });

        var package = await _context.ServicePackages
     .Include(x => x.DurationOptions)
     .FirstOrDefaultAsync(x =>
         x.ServicePackageId == packageId);

        if (package == null)
        {
            return NotFound(new
            {
                success = false,
                message = "KhÃ´ng tÃ¬m tháº¥y gÃ³i cÆ°á»›c."
            });
        }

        var code = request.PackageCode.Trim();

        if (await _context.ServicePackages.AnyAsync(x =>
            x.ServicePackageId != packageId &&
            x.PackageCode == code))
        {
            return Conflict(new
            {
                success = false,
                message = "MÃ£ gÃ³i cÆ°á»›c Ä‘Ã£ Ä‘Æ°á»£c sá»­ dá»¥ng."
            });
        }

        package.PackageCode = code;
        package.PackageName = request.PackageName.Trim();
        package.Description = Clean(request.Description);
        package.ThumbnailUrl = Clean(request.ThumbnailUrl);
        package.Price = request.Price;
        package.BillingCycle = request.BillingCycle.Trim();
        package.SpeedDescription = Clean(request.SpeedDescription);
        package.ContractDurationMonths = request.ContractDurationMonths;
        package.IsActive = request.IsActive;
        package.DisplayOrder = request.DisplayOrder;
        package.UpdatedAt = DateTime.UtcNow;

        var now = DateTime.UtcNow;

        var requestedDurations = request.DurationOptions
            .Select(x => x.DurationMonths)
            .ToHashSet();

        // Những lựa chọn không còn được gửi lên sẽ bị tắt,
        // không xóa khỏi database.
        foreach (var existing in package.DurationOptions)
        {
            if (!requestedDurations.Contains(existing.DurationMonths))
            {
                existing.IsActive = false;
                existing.UpdatedAt = now;
            }
        }

        // Cập nhật lựa chọn đã có hoặc thêm lựa chọn mới.
        foreach (var option in request.DurationOptions)
        {
            var existing = package.DurationOptions
                .FirstOrDefault(x => x.DurationMonths == option.DurationMonths);

            if (existing == null)
            {
                package.DurationOptions.Add(new ServicePackageDurationOption
                {
                    DurationMonths = option.DurationMonths,
                    Price = option.Price,
                    IsActive = option.IsActive,
                    DisplayOrder = option.DisplayOrder,
                    CreatedAt = now
                });
            }
            else
            {
                existing.Price = option.Price;
                existing.IsActive = option.IsActive;
                existing.DisplayOrder = option.DisplayOrder;
                existing.UpdatedAt = now;
            }
        }

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Cáº­p nháº­t gÃ³i cÆ°á»›c thÃ nh cÃ´ng."
        });
    }

    // PATCH: api/admin/services/packages/1/status
    [Authorize(Roles = "ADMIN")]
    [HttpPatch("packages/{packageId:int}/status")]
    public async Task<IActionResult> UpdatePackageStatus(
        int packageId,
        [FromBody] UpdateActiveStatusRequest request)
    {
        var package = await _context.ServicePackages
    .Include(x => x.DurationOptions)
    .FirstOrDefaultAsync(x =>
        x.ServicePackageId == packageId);

        if (package == null)
        {
            return NotFound(new
            {
                message = "KhÃ´ng tÃ¬m tháº¥y gÃ³i cÆ°á»›c."
            });
        }

        package.IsActive = request.IsActive;
        package.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = request.IsActive
                ? "ÄÃ£ má»Ÿ bÃ¡n gÃ³i cÆ°á»›c."
                : "ÄÃ£ ngá»«ng bÃ¡n gÃ³i cÆ°á»›c."
        });
    }

    private static string? ValidateService(SaveServiceRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ServiceCode) ||
            request.ServiceCode.Trim().Length > 50)
            return "MÃ£ dá»‹ch vá»¥ báº¯t buá»™c vÃ  khÃ´ng quÃ¡ 50 kÃ½ tá»±.";

        if (string.IsNullOrWhiteSpace(request.ServiceName) ||
            request.ServiceName.Trim().Length > 200)
            return "TÃªn dá»‹ch vá»¥ báº¯t buá»™c vÃ  khÃ´ng quÃ¡ 200 kÃ½ tá»±.";

        if (string.IsNullOrWhiteSpace(request.Slug) ||
            request.Slug.Trim().Length > 200)
            return "Slug báº¯t buá»™c vÃ  khÃ´ng quÃ¡ 200 kÃ½ tá»±.";

        if (request.ShortDescription?.Length > 500)
            return "MÃ´ táº£ ngáº¯n khÃ´ng Ä‘Æ°á»£c quÃ¡ 500 kÃ½ tá»±.";

        if (request.Description?.Length > 4000)
            return "MÃ´ táº£ khÃ´ng Ä‘Æ°á»£c quÃ¡ 4000 kÃ½ tá»±.";

        if (request.ThumbnailUrl?.Length > 500)
            return "ÄÆ°á»ng dáº«n áº£nh khÃ´ng Ä‘Æ°á»£c quÃ¡ 500 kÃ½ tá»±.";

        return null;
    }

    private static string? ValidatePackage(
        SaveServicePackageRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.PackageCode) ||
            request.PackageCode.Trim().Length > 50)
            return "MÃ£ gÃ³i báº¯t buá»™c vÃ  khÃ´ng quÃ¡ 50 kÃ½ tá»±.";

        if (string.IsNullOrWhiteSpace(request.PackageName) ||
            request.PackageName.Trim().Length > 200)
            return "TÃªn gÃ³i báº¯t buá»™c vÃ  khÃ´ng quÃ¡ 200 kÃ½ tá»±.";

        if (request.Description?.Length > 2000)
            return "MÃ´ táº£ gÃ³i khÃ´ng Ä‘Æ°á»£c quÃ¡ 2000 kÃ½ tá»±.";

        if (request.ThumbnailUrl?.Length > 500)
            return "ÄÆ°á»ng dáº«n áº£nh gÃ³i khÃ´ng Ä‘Æ°á»£c quÃ¡ 500 kÃ½ tá»±.";

        if (request.Price < 0)
            return "GiÃ¡ gÃ³i khÃ´ng Ä‘Æ°á»£c lÃ  sá»‘ Ã¢m.";

        if (string.IsNullOrWhiteSpace(request.BillingCycle) ||
            request.BillingCycle.Trim().Length > 30)
            return "Chu ká»³ thanh toÃ¡n báº¯t buá»™c vÃ  khÃ´ng quÃ¡ 30 kÃ½ tá»±.";

        if (request.SpeedDescription?.Length > 200)
            return "MÃ´ táº£ tá»‘c Ä‘á»™ khÃ´ng Ä‘Æ°á»£c quÃ¡ 200 kÃ½ tá»±.";

        if (request.ContractDurationMonths < 0)
            return "Thá»i háº¡n há»£p Ä‘á»“ng khÃ´ng há»£p lá»‡.";
        if (request.DurationOptions == null ||
            request.DurationOptions.Count == 0)
            return "Vui lòng cấu hình ít nhất một thời hạn đăng ký.";

        if (!request.DurationOptions.Any(x => x.IsActive))
            return "Phải có ít nhất một thời hạn đăng ký đang được bật.";

        if (request.DurationOptions.Any(x =>
            x.DurationMonths < 1 || x.DurationMonths > 120))
            return "Thời hạn đăng ký phải từ 1 đến 120 tháng.";

        if (request.DurationOptions.Any(x => x.Price < 0))
            return "Giá theo thời hạn không được là số âm.";

        if (request.DurationOptions.Any(x => x.DisplayOrder < 0))
            return "Thứ tự hiển thị không được là số âm.";

        if (request.DurationOptions
            .GroupBy(x => x.DurationMonths)
            .Any(g => g.Count() > 1))
            return "Không được cấu hình trùng thời hạn đăng ký.";
        return null;
    }

    private static string? Clean(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim();
    }
}

public class SaveServiceRequest
{
    public string ServiceCode { get; set; } = string.Empty;
    public string ServiceName { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? ThumbnailUrl { get; set; }
    public bool IsActive { get; set; } = true;
    public int DisplayOrder { get; set; }
}

public class SaveServicePackageRequest
{
    public string PackageCode { get; set; } = string.Empty;

    public string PackageName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? ThumbnailUrl { get; set; }

    public decimal Price { get; set; }

    public string BillingCycle { get; set; } = "Monthly";

    public string? SpeedDescription { get; set; }

    public int? ContractDurationMonths { get; set; }

    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }

    public List<SaveServicePackageDurationOptionRequest> DurationOptions
    {
        get;
        set;
    } = new();
}

public class SaveServicePackageDurationOptionRequest
{
    public int DurationMonths { get; set; }

    public decimal Price { get; set; }

    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }
}

public class UpdateActiveStatusRequest
{
    public bool IsActive { get; set; }
}
