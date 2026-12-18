using Microsoft.AspNetCore.Mvc;
using VNPT.Application.Interfaces;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/location-normalization")]
public class LocationNormalizationController : ControllerBase
{
    private readonly ILocationNormalizationService _service;

    public LocationNormalizationController(
        ILocationNormalizationService service)
    {
        _service = service;
    }

    /// <summary>
    /// Xem trước các địa điểm cần chuẩn hóa.
    /// Chỉ đọc dữ liệu, không cập nhật database.
    /// </summary>
    [HttpGet("preview")]
    public async Task<IActionResult> GetPreview(
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 100,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 200);

        var total = await _service.CountPendingAsync(
            cancellationToken);

        var items = await _service.GetPreviewAsync(
            page,
            pageSize,
            cancellationToken);

        return Ok(new
        {
            page,
            pageSize,
            total,
            totalPages = (int)Math.Ceiling(
                total / (double)pageSize),
            items
        });
    }

    /// <summary>
    /// Thống kê kết quả nhận diện địa giới hành chính.
    /// </summary>
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(
        CancellationToken cancellationToken)
    {
        var summary = await _service.GetSummaryAsync(
            cancellationToken);

        return Ok(summary);
    }

    /// <summary>
    /// Lấy danh sách bản ghi cần kiểm tra.
    /// type:
    /// unidentified = Không nhận diện được tỉnh/thành.
    /// multi-province = Có nhiều tỉnh/thành khác nhau trong địa chỉ.
    /// low = Độ tin cậy thấp.
    /// </summary>
    [HttpGet("review")]
    public async Task<IActionResult> GetReview(
        [FromQuery] string type = "unidentified",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 100,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 200);

        var allowedTypes = new[]
        {
            "unidentified",
            "multi-province",
            "low"
        };

        if (!allowedTypes.Contains(
                type,
                StringComparer.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "type phải là unidentified, multi-province hoặc low."
            });
        }

        var items = await _service.GetReviewAsync(
            type,
            page,
            pageSize,
            cancellationToken);

        return Ok(new
        {
            type,
            page,
            pageSize,
            items
        });
    }

    /// <summary>
    /// Trạng thái tổng số bản ghi đang chờ chuẩn hóa.
    /// </summary>
    [HttpGet("status")]
    public async Task<IActionResult> GetStatus(
        CancellationToken cancellationToken)
    {
        var totalPending = await _service.CountPendingAsync(
            cancellationToken);

        return Ok(new
        {
            totalPending,
            message = "Du lieu chi duoc doc de xem truoc. Chua cap nhat database."
        });
    }
}