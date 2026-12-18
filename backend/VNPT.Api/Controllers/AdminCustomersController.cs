using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/customers")]
[Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
public class AdminCustomersController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminCustomersController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/admin/customers?keyword=&isActive=&page=1&pageSize=10
    [HttpGet]
    public async Task<IActionResult> GetCustomers(
        [FromQuery] string? keyword,
        [FromQuery] bool? isActive,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 5, 100);

        var query = _context.Customers.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var search = keyword.Trim();

            query = query.Where(x =>
                x.CustomerCode.Contains(search) ||
                x.FullName.Contains(search) ||
                x.PhoneNumber.Contains(search) ||
                (x.Email != null && x.Email.Contains(search)));
        }

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.CustomerId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                customerId = x.CustomerId,
                customerCode = x.CustomerCode,
                fullName = x.FullName,
                phoneNumber = x.PhoneNumber,
                email = x.Email,
                address = x.Address,
                province = x.Province,
                district = x.District,
                ward = x.Ward,
                isActive = x.IsActive,
                createdAt = x.CreatedAt,
                registrationCount = _context.RegistrationRequests
                    .Count(r => r.CustomerId == x.CustomerId)
            })
            .ToListAsync();

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(totalCount / (double)pageSize)
        });
    }

    // GET: api/admin/customers/5
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetCustomerDetail(int id)
    {
        var customer = await _context.Customers
            .AsNoTracking()
            .Where(x => x.CustomerId == id)
            .Select(x => new
            {
                customerId = x.CustomerId,
                customerCode = x.CustomerCode,
                fullName = x.FullName,
                phoneNumber = x.PhoneNumber,
                email = x.Email,
                address = x.Address,
                province = x.Province,
                district = x.District,
                ward = x.Ward,
                isActive = x.IsActive,
                createdAt = x.CreatedAt,
                updatedAt = x.UpdatedAt
            })
            .FirstOrDefaultAsync();

        if (customer == null)
        {
            return NotFound(new { message = "Không tìm thấy khách hàng." });
        }

        var registrations = await _context.RegistrationRequests
            .AsNoTracking()
            .Where(x => x.CustomerId == id)
            .Include(x => x.Service)
            .Include(x => x.ServicePackage)
            .Include(x => x.Histories)
            .OrderByDescending(x => x.SubmittedAt)
            .Select(x => new
            {
                registrationRequestId = x.RegistrationRequestId,
                requestCode = x.RequestCode,
                serviceName = x.Service.ServiceName,
                packageName = x.ServicePackage != null
                    ? x.ServicePackage.PackageName
                    : null,
                packagePrice = x.PackagePriceSnapshot,
                durationMonths = x.DurationMonths,
                status = x.Status.ToString(),
                installationAddress = x.InstallationAddress,
                submittedAt = x.SubmittedAt,
                updatedAt = x.UpdatedAt,
                history = x.Histories
                    .OrderByDescending(h => h.ChangedAt)
                    .Select(h => new
                    {
                        previousStatus = h.PreviousStatus != null
                            ? h.PreviousStatus.ToString()
                            : null,
                        newStatus = h.NewStatus.ToString(),
                        note = h.Note,
                        changedByName = h.ChangedByName,
                        changedAt = h.ChangedAt
                    })
                    .ToList()
            })
            .ToListAsync();

        return Ok(new
        {
            customer,
            registrations,
            registrationCount = registrations.Count
        });
    }
}
