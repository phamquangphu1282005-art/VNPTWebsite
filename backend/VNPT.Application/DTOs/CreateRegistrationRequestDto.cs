
using System.ComponentModel.DataAnnotations;

namespace VNPT.Application.DTOs;

public class CreateRegistrationRequestDto
{
    public string? FullName { get; set; }

    [Required(ErrorMessage = "Vui lòng nhập số điện thoại.")]
    [StringLength(20, ErrorMessage = "Số điện thoại không hợp lệ.")]
    [RegularExpression(
        @"^[0-9+\-\s()]{9,20}$",
        ErrorMessage = "Số điện thoại không đúng định dạng."
    )]
    public string PhoneNumber { get; set; } = string.Empty;

    public string? Email { get; set; }

    [Required]
    [Range(1, int.MaxValue, ErrorMessage = "Dịch vụ không hợp lệ.")]
    public int ServiceId { get; set; }

    public int? ServicePackageId { get; set; }

    public int? DurationMonths { get; set; }

    public string? InstallationAddress { get; set; }

    public string? CustomerNote { get; set; }
}
