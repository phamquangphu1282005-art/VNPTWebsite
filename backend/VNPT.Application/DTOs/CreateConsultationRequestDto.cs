
using System.ComponentModel.DataAnnotations;

namespace VNPT.Application.DTOs;

public class CreateConsultationRequestDto
{
    [Required(ErrorMessage = "Vui lòng nhập họ tên.")]
    [StringLength(150, MinimumLength = 2,
        ErrorMessage = "Họ tên phải từ 2 đến 150 ký tự.")]
    public string FullName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại.")]
    [RegularExpression(
        @"^(0|\+84)(3|5|7|8|9)[0-9]{8}$",
        ErrorMessage = "Số điện thoại di động Việt Nam không hợp lệ.")]
    public string PhoneNumber { get; set; } = string.Empty;

    [Required(ErrorMessage = "Thiếu thông tin dịch vụ.")]
    [Range(1, int.MaxValue,
        ErrorMessage = "Dịch vụ không hợp lệ.")]
    public int ServiceId { get; set; }

    public int? ServicePackageId { get; set; }
    [Range(1, 120,
    ErrorMessage = "Thời hạn đăng ký phải từ 1 đến 120 tháng.")]
    public int? DurationMonths { get; set; }
}
