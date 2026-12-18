
namespace VNPT.Domain.Entities.Services;

public class Service
{
    public int ServiceId { get; set; }

    public string ServiceCode { get; set; } = string.Empty;

    public string ServiceName { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    // FixedInternet, Mobile, Television, FixedTelephone, Other
    public string ServiceCategory { get; set; } = "Other";

    public string? ShortDescription { get; set; }

    public string? Description { get; set; }

    public string? ThumbnailUrl { get; set; }

    public bool IsActive { get; set; } = true;

    public int DisplayOrder { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public ICollection<ServicePackage> Packages { get; set; }
        = new List<ServicePackage>();
}
