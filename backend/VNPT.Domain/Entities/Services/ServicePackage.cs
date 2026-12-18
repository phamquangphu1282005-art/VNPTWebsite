
namespace VNPT.Domain.Entities.Services;

public class ServicePackage
{
    public int ServicePackageId { get; set; }

    public int ServiceId { get; set; }

    public string PackageCode { get; set; } = string.Empty;

    public string PackageName { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? ThumbnailUrl { get; set; }

    public decimal Price { get; set; }

    public string BillingCycle { get; set; } = "Monthly";

    // Internet: tốc độ gói cước.
    public string? SpeedDescription { get; set; }

    public int? ContractDurationMonths { get; set; }

    // Household, Student, Business, Individual...
    public string? TargetCustomer { get; set; }

    // Thông tin dung lượng dành cho gói di động.
    public decimal? DataAllowance { get; set; }

    public string? DataAllowanceUnit { get; set; }

    // Ví dụ: Daily, Monthly.
    public string? DataAllowancePeriod { get; set; }

    // Số phút gọi.
    public int? OnNetMinutes { get; set; }

    public int? OffNetMinutes { get; set; }

    public int? SmsCount { get; set; }

    // Thông tin thiết bị dành cho Internet.
    public bool? RouterIncluded { get; set; }

    public decimal? InstallationFee { get; set; }

    // Thông tin SIM dành cho dịch vụ di động.
    public string? SimType { get; set; }

    public string? EligibleSubscribers { get; set; }

    // Điều kiện và quyền lợi.
    public string? RegistrationConditions { get; set; }

    public string? OtherBenefits { get; set; }

    public string? CoverageNotes { get; set; }

    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public ICollection<ServicePackageDurationOption> DurationOptions { get; set; }
        = new List<ServicePackageDurationOption>();
    public Service Service { get; set; } = null!;

}
