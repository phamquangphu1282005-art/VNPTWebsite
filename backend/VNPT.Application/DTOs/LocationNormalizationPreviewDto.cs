
namespace VNPT.Application.DTOs;

/// <summary>
/// Kết quả đề xuất chuẩn hóa địa giới hành chính.
/// Chỉ phục vụ xem trước, không cập nhật database.
/// </summary>
public class LocationNormalizationPreviewDto
{
    public int LocationId { get; set; }

    public string LocationCode { get; set; } = string.Empty;

    public string LocationName { get; set; } = string.Empty;

    /// <summary>
    /// Địa chỉ gốc, giữ nguyên để đối chiếu.
    /// </summary>
    public string OriginalAddress { get; set; } = string.Empty;

    /// <summary>
    /// Tỉnh/thành hiện lưu trong database.
    /// </summary>
    public string CurrentProvince { get; set; } = string.Empty;

    /// <summary>
    /// Phường/xã hiện lưu trong database.
    /// </summary>
    public string? CurrentWard { get; set; }

    /// <summary>
    /// Tỉnh/thành được đề xuất theo địa giới hiện hành.
    /// </summary>
    public string? SuggestedProvince { get; set; }

    /// <summary>
    /// Phường/xã được đề xuất theo địa giới hiện hành.
    /// </summary>
    public string? SuggestedWard { get; set; }

    /// <summary>
    /// Mức độ tin cậy: High, Medium, Low hoặc None.
    /// </summary>
    public string Confidence { get; set; } = "None";

    /// <summary>
    /// Lý do đưa ra đề xuất hoặc lý do cần kiểm tra.
    /// </summary>
    public string Reason { get; set; } = string.Empty;

    /// <summary>
    /// Trạng thái kiểm tra.
    /// </summary>
    public string ReviewStatus { get; set; } = "Pending";
}
