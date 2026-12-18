using VNPT.Application.DTOs;

namespace VNPT.Application.Interfaces;

public interface IServiceQueryService
{
    Task<List<ServiceDto>> GetActiveServicesAsync();

    Task<ServiceDto?> GetServiceBySlugAsync(string slug);
}