using VNPT.Application.DTOs;

namespace VNPT.Application.Interfaces;

public interface ILocationNormalizationService
{
    Task<List<LocationNormalizationPreviewDto>> GetPreviewAsync(
        int page = 1,
        int pageSize = 100,
        CancellationToken cancellationToken = default);

    Task<int> CountPendingAsync(
        CancellationToken cancellationToken = default);

    Task<LocationNormalizationSummaryDto> GetSummaryAsync(
        CancellationToken cancellationToken = default);

    Task<List<LocationNormalizationPreviewDto>> GetReviewAsync(
        string type,
        int page = 1,
        int pageSize = 100,
        CancellationToken cancellationToken = default);
}