using System.ComponentModel.DataAnnotations;

namespace VNPT.Api.Models.Auth;

public class LoginRequestDto
{
    [Required]
    [StringLength(100)]
    public string Username { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string Password { get; set; } = string.Empty;
}
