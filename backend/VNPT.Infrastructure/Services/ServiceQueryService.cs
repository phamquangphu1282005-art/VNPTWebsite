
using Microsoft.EntityFrameworkCore;
using VNPT.Application.DTOs;
using VNPT.Application.Interfaces;
using VNPT.Infrastructure.Data;

namespace VNPT.Infrastructure.Services;

public class ServiceQueryService : IServiceQueryService
{
    private readonly ApplicationDbContext _context;

    public ServiceQueryService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task<List<ServiceDto>> GetActiveServicesAsync()
    {
        return await _context.Services
            .AsNoTracking()
            .Where(s => s.IsActive)
            .OrderBy(s => s.DisplayOrder)
            .ThenBy(s => s.ServiceName)
            .Select(s => new ServiceDto
            {
                ServiceId = s.ServiceId,
                ServiceCode = s.ServiceCode,
                ServiceName = s.ServiceName,
                Slug = s.Slug,
                ShortDescription = s.ShortDescription,
                Description = s.Description,
                ThumbnailUrl = s.ThumbnailUrl,

                Packages = s.Packages
                    .Where(p => p.IsActive)
                    .OrderBy(p => p.DisplayOrder)
                    .ThenBy(p => p.PackageName)
                    .Select(p => new ServicePackageDto
                    {
                        ServicePackageId = p.ServicePackageId,
                        PackageCode = p.PackageCode,
                        PackageName = p.PackageName,
                        Description = p.Description,
                        ThumbnailUrl = p.ThumbnailUrl,
                        Price = p.Price,
                        BillingCycle = p.BillingCycle,
                        SpeedDescription = p.SpeedDescription,
                        ContractDurationMonths = p.ContractDurationMonths,

                        DurationOptions = p.DurationOptions
                            .Where(d => d.IsActive)
                            .OrderBy(d => d.DisplayOrder)
                            .ThenBy(d => d.DurationMonths)
                            .Select(d => new ServicePackageDurationOptionDto
                            {
                                DurationMonths = d.DurationMonths,
                                Price = d.Price
                            })
                            .ToList()
                    })
                    .ToList()
            })
            .ToListAsync();
    }

    public async Task<ServiceDto?> GetServiceBySlugAsync(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return null;
        }

        return await _context.Services
            .AsNoTracking()
            .Where(s => s.IsActive && s.Slug == slug)
            .Select(s => new ServiceDto
            {
                ServiceId = s.ServiceId,
                ServiceCode = s.ServiceCode,
                ServiceName = s.ServiceName,
                Slug = s.Slug,
                ShortDescription = s.ShortDescription,
                Description = s.Description,
                ThumbnailUrl = s.ThumbnailUrl,

                Packages = s.Packages
                    .Where(p => p.IsActive)
                    .OrderBy(p => p.DisplayOrder)
                    .ThenBy(p => p.PackageName)
                    .Select(p => new ServicePackageDto
                    {
                        ServicePackageId = p.ServicePackageId,
                        PackageCode = p.PackageCode,
                        PackageName = p.PackageName,
                        Description = p.Description,
                        ThumbnailUrl = p.ThumbnailUrl,
                        Price = p.Price,
                        BillingCycle = p.BillingCycle,
                        SpeedDescription = p.SpeedDescription,
                        ContractDurationMonths = p.ContractDurationMonths,

                        DurationOptions = p.DurationOptions
                            .Where(d => d.IsActive)
                            .OrderBy(d => d.DisplayOrder)
                            .ThenBy(d => d.DurationMonths)
                            .Select(d => new ServicePackageDurationOptionDto
                            {
                                DurationMonths = d.DurationMonths,
                                Price = d.Price
                            })
                            .ToList()
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();
    }
}
