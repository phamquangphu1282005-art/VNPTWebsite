
using VNPT.Domain.Entities.Customers;
using VNPT.Domain.Entities.Employees;
using VNPT.Domain.Entities.Services;
using VNPT.Domain.Enums;

namespace VNPT.Domain.Entities.Registrations;

public class RegistrationRequest
{
    public int RegistrationRequestId { get; set; }

    public string RequestCode { get; set; } = string.Empty;

    public int CustomerId { get; set; }

    public int ServiceId { get; set; }

    public int? ServicePackageId { get; set; }
    // Thời hạn khách đã chọn tại thời điểm đăng ký.
    public int? DurationMonths { get; set; }

    // Giá gói được chốt tại thời điểm đăng ký.
    public decimal? PackagePriceSnapshot { get; set; }

    public string? InstallationAddress { get; set; }

    public string? CustomerNote { get; set; }

    // Trạng thái xử lý đăng ký
    public RegistrationStatus Status { get; set; }
        = RegistrationStatus.Submitted;

    // Nhân viên phụ trách đăng ký
    public int? AssignedEmployeeId { get; set; }

    public Employee? AssignedEmployee { get; set; }

    // Kỹ thuật viên phụ trách lắp đặt
    public int? AssignedTechnicianId { get; set; }

    public Employee? AssignedTechnician { get; set; }

    // Thông tin lịch lắp đặt
    public DateTime? ScheduledAt { get; set; }

    // Trạng thái lắp đặt
    public InstallationStatus InstallationStatus { get; set; }
        = InstallationStatus.NotScheduled;

    // Kết quả và lý do thất bại
    public string? InstallationResult { get; set; }

    public string? FailureReason { get; set; }

    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public Customer Customer { get; set; } = null!;

    public Service Service { get; set; } = null!;

    public ServicePackage? ServicePackage { get; set; }

    public ICollection<RegistrationHistory> Histories { get; set; }
        = new List<RegistrationHistory>();
}
