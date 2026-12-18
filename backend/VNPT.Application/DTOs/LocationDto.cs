
namespace VNPT.Application.DTOs;

public class LocationDto
{
    public long LocationId { get; set; }

    public string LocationCode { get; set; } = string.Empty;

    public string LocationName { get; set; } = string.Empty;

    public string Province { get; set; } = string.Empty;

    public string? District { get; set; }

    public string? Ward { get; set; }

    public string Address { get; set; } = string.Empty;

    public string? PhoneNumber { get; set; }

    public string? Email { get; set; }

    public string? OpeningHours { get; set; }

    public decimal? Latitude { get; set; }

    public decimal? Longitude { get; set; }
}

