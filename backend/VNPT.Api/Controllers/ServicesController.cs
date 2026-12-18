
using Microsoft.AspNetCore.Mvc;
using VNPT.Application.Interfaces;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ServicesController : ControllerBase
{
    private readonly IServiceQueryService _serviceQueryService;

    public ServicesController(
        IServiceQueryService serviceQueryService)
    {
        _serviceQueryService = serviceQueryService;
    }

    // GET: api/services
    [HttpGet]
    public async Task<IActionResult> GetActiveServices()
    {
        var services = await _serviceQueryService
            .GetActiveServicesAsync();

        return Ok(services);
    }

    // GET: api/services/{slug}
    [HttpGet("{slug}")]
    public async Task<IActionResult> GetServiceBySlug(string slug)
    {
        var service = await _serviceQueryService
            .GetServiceBySlugAsync(slug);

        if (service == null)
        {
            return NotFound(new
            {
                message = "Khong tim thay dich vu."
            });
        }

        return Ok(service);
    }
}
