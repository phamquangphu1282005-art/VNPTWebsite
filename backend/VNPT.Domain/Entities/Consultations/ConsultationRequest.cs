
namespace VNPT.Domain.Entities.Consultations;

public class ConsultationRequest
{
    public int ConsultationRequestId { get; set; }

    public string RequestCode { get; set; } = string.Empty;

    public string FullName { get; set; } = string.Empty;

    public string PhoneNumber { get; set; } = string.Empty;

    public int? ServiceId { get; set; }

    public int? ServicePackageId { get; set; }
    public int? DurationMonths { get; set; }
    // Lựa chọn cuối cùng sau khi nhân viên tư vấn thống nhất với khách.
    public int? FinalServicePackageId { get; set; }

    public int? FinalDurationMonths { get; set; }

    // Thông tin nhân viên và thời điểm xác nhận.
    public string? AgreedByName { get; set; }

    public DateTime? AgreedAt { get; set; }
    // New, Contacted, Registered, Declined
    public string Status { get; set; } = "New";

    public string? AdminNote { get; set; }

    public DateTime SubmittedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }
}
