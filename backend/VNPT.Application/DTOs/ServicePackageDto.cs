
namespace VNPT.Application.DTOs;

public class ServicePackageDto
{
    public int ServicePackageId { get; set; }

    public string PackageCode { get; set; } = string.Empty;

    public string PackageName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? ThumbnailUrl { get; set; }

    public decimal Price { get; set; }

    public string BillingCycle { get; set; } = string.Empty;

    public string? SpeedDescription { get; set; }

    public int? ContractDurationMonths { get; set; }

    public List<ServicePackageDurationOptionDto> DurationOptions { get; set; }
        = new();
}

public class ServicePackageDurationOptionDto
{
    public int DurationMonths { get; set; }

    public decimal Price { get; set; }
}
