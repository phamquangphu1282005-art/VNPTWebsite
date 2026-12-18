
using VNPT.Application.DTOs;

namespace VNPT.Application.Interfaces;

public interface ILocationQueryService
{
    Task<List<LocationDto>> GetLocationsAsync(
        string? keyword = null,
        string? province = null,
        string? district = null,
        string? ward = null);

    Task<List<string>> GetProvincesAsync();
}
