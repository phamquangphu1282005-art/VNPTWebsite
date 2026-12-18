using VNPT.Domain.Entities.Employees;
using VNPT.Domain.Entities.Registrations;
using VNPT.Domain.Enums;

namespace VNPT.Domain.Entities.Subscriptions;

public class Subscription
{
    public int SubscriptionId { get; set; }

    // Mỗi hồ sơ đăng ký chỉ tạo một thuê bao.
    public int RegistrationRequestId { get; set; }

    public DateTime StartAt { get; set; }

    public DateTime ExpiresAt { get; set; }

    public int DurationMonths { get; set; }

    public int DurationDays { get; set; }

    public decimal PriceSnapshot { get; set; }

    public SubscriptionStatus Status { get; set; } = SubscriptionStatus.Active;

    public int? AssignedEmployeeId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public RegistrationRequest RegistrationRequest { get; set; } = null!;

    public Employee? AssignedEmployee { get; set; }

    public ICollection<SubscriptionContactHistory> ContactHistories { get; set; }
        = new List<SubscriptionContactHistory>();
}
