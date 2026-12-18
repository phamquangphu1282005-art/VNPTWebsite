
namespace VNPT.Domain.Entities.Services;

public class ServicePackageDurationOption
{
    public int ServicePackageDurationOptionId { get; set; }

    public int ServicePackageId { get; set; }

    // Thời hạn khách được phép lựa chọn.
    public int DurationMonths { get; set; }

    // Giá áp dụng riêng cho thời hạn này.
    public decimal Price { get; set; }

    // Admin có thể bật hoặc tắt từng lựa chọn.
    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public ServicePackage ServicePackage { get; set; } = null!;
}
