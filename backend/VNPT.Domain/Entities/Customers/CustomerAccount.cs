
using VNPT.Domain.Entities.Identity;

namespace VNPT.Domain.Entities.Customers;

public class CustomerAccount
{
    public int CustomerAccountId { get; set; }

    public string Username { get; set; } = string.Empty;

    public string PasswordHash { get; set; } = string.Empty;

    public int CustomerId { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public DateTime? LastLoginAt { get; set; }

    public Customer Customer { get; set; } = null!;
}
