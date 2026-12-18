
using System.ComponentModel.DataAnnotations;

namespace VNPT.Application.DTOs;

public class RegisterConsultationRequestDto
{
    // Nhân viên chọn gói nếu yêu cầu tư vấn chưa có gói.
    public int? ServicePackageId { get; set; }

    [Range(
        1,
        120,
        ErrorMessage = "Thời hạn đăng ký phải từ 1 đến 120 tháng."
    )]
    public int? DurationMonths { get; set; }
}
