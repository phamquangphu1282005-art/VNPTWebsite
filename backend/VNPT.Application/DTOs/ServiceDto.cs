namespace VNPT.Application.DTOs;

public class ServiceDto
{
    public int ServiceId { get; set; }

    public string ServiceCode { get; set; } = string.Empty;

    public string ServiceName { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string? ShortDescription { get; set; }

    public string? Description { get; set; }

    public string? ThumbnailUrl { get; set; }

    public List<ServicePackageDto> Packages { get; set; } = new();
}