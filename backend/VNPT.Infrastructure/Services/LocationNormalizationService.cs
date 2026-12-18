using System.Globalization;
using System.Text;
using Microsoft.EntityFrameworkCore;
using VNPT.Application.DTOs;
using VNPT.Application.Interfaces;
using VNPT.Infrastructure.Data;
using VNPT.Domain.Entities.Locations;
namespace VNPT.Infrastructure.Services;

public class LocationNormalizationService : ILocationNormalizationService
{
    private readonly ApplicationDbContext _context;

    public LocationNormalizationService(ApplicationDbContext context)
    {
        _context = context;
    }

    // Ánh xạ tên tỉnh/thành cũ sang tỉnh/thành hiện tại.
    private static readonly (string OldProvince, string NewProvince)[] ProvinceMappings =
    [
        ("An Giang", "An Giang"),
        ("Bà Rịa - Vũng Tàu", "Thành phố Hồ Chí Minh"),
        ("Bắc Giang", "Bắc Ninh"),
        ("Bắc Kạn", "Thái Nguyên"),
        ("Bạc Liêu", "Cà Mau"),
        ("Bắc Ninh", "Bắc Ninh"),
        ("Bến Tre", "Vĩnh Long"),
        ("Bình Định", "Gia Lai"),
        ("Bình Dương", "Thành phố Hồ Chí Minh"),
        ("Bình Phước", "Đồng Nai"),
        ("Bình Thuận", "Lâm Đồng"),
        ("Cà Mau", "Cà Mau"),
        ("Cần Thơ", "Cần Thơ"),
        ("Cao Bằng", "Cao Bằng"),
        ("Đà Nẵng", "Đà Nẵng"),
        ("Đắk Lắk", "Đắk Lắk"),
        ("Đắk Nông", "Lâm Đồng"),
        ("Điện Biên", "Điện Biên"),
        ("Đồng Nai", "Đồng Nai"),
        ("Đồng Tháp", "Đồng Tháp"),
        ("Gia Lai", "Gia Lai"),
        ("Hà Giang", "Tuyên Quang"),
        ("Hà Nam", "Ninh Bình"),
        ("Hà Nội", "Hà Nội"),
        ("Hà Tĩnh", "Hà Tĩnh"),
        ("Hải Dương", "Hải Phòng"),
        ("Hải Phòng", "Hải Phòng"),
        ("Hậu Giang", "Cần Thơ"),
        ("Hòa Bình", "Phú Thọ"),
        ("Hưng Yên", "Hưng Yên"),
        ("Khánh Hòa", "Khánh Hòa"),
        ("Kiên Giang", "An Giang"),
        ("Kon Tum", "Quảng Ngãi"),
        ("Lai Châu", "Lai Châu"),
        ("Lâm Đồng", "Lâm Đồng"),
        ("Lạng Sơn", "Lạng Sơn"),
        ("Lào Cai", "Lào Cai"),
        ("Long An", "Tây Ninh"),
        ("Nam Định", "Ninh Bình"),
        ("Nghệ An", "Nghệ An"),
        ("Ninh Bình", "Ninh Bình"),
        ("Ninh Thuận", "Khánh Hòa"),
        ("Phú Thọ", "Phú Thọ"),
        ("Phú Yên", "Đắk Lắk"),
        ("Quảng Bình", "Quảng Trị"),
        ("Quảng Nam", "Đà Nẵng"),
        ("Quảng Ngãi", "Quảng Ngãi"),
        ("Quảng Ninh", "Quảng Ninh"),
        ("Quảng Trị", "Quảng Trị"),
        ("Sóc Trăng", "Cần Thơ"),
        ("Sơn La", "Sơn La"),
        ("Tây Ninh", "Tây Ninh"),
        ("Thái Bình", "Hưng Yên"),
        ("Thái Nguyên", "Thái Nguyên"),
        ("Thanh Hóa", "Thanh Hóa"),
        ("Thừa Thiên Huế", "Huế"),
        ("Huế", "Huế"),
        ("Tiền Giang", "Đồng Tháp"),
        ("Thành phố Hồ Chí Minh", "Thành phố Hồ Chí Minh"),
        ("Trà Vinh", "Vĩnh Long"),
        ("Tuyên Quang", "Tuyên Quang"),
        ("Vĩnh Long", "Vĩnh Long"),
        ("Vĩnh Phúc", "Phú Thọ"),
        ("Yên Bái", "Lào Cai")
    ];

    private static readonly (string Alias, string Province)[] ExtraAliases =
    [
        ("TPHN", "Hà Nội"),
        ("TP Hà Nội", "Hà Nội"),
        ("Thành phố Hà Nội", "Hà Nội"),
        ("TP Hồ Chí Minh", "Thành phố Hồ Chí Minh"),
        ("TPHCM", "Thành phố Hồ Chí Minh"),
        ("TP HCM", "Thành phố Hồ Chí Minh"),
        ("TP. HCM", "Thành phố Hồ Chí Minh"),
        ("TP Cần Thơ", "Cần Thơ"),
        ("Thành phố Cần Thơ", "Cần Thơ"),
        ("TP Hải Phòng", "Hải Phòng"),
        ("Thành phố Hải Phòng", "Hải Phòng"),
        ("TP Đà Nẵng", "Đà Nẵng"),
        ("Thành phố Đà Nẵng", "Đà Nẵng"),
        ("Thành phố Huế", "Huế"),
        ("HG", "Tuyên Quang")

    ];

    private static readonly (string Alias, string Province)[] AllAliases =
        BuildAliases();

    private static (string Alias, string Province)[] BuildAliases()
    {
        return ProvinceMappings
            .Select(x => (
                Alias: Normalize(x.OldProvince),
                Province: x.NewProvince))
            .Concat(
                ExtraAliases.Select(x => (
                    Alias: Normalize(x.Alias),
                    Province: x.Province)))
            .Distinct()
            .OrderByDescending(x => x.Alias.Length)
            .ToArray();
    }

    // Lấy danh sách bản ghi đang chờ chuẩn hóa.
    private IQueryable<Location> GetPendingQuery()
    {
        return _context.Locations
            .AsNoTracking()
            .Where(x =>
                x.LocationCode.StartsWith("VNPT-API-") &&
                x.Province == "Chưa xác định");
    }

    public async Task<List<LocationNormalizationPreviewDto>> GetPreviewAsync(
        int page = 1,
        int pageSize = 100,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 200);

        var locations = await GetPendingQuery()
            .OrderBy(x => x.LocationId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(cancellationToken);

        return locations
            .Select(ToPreviewDto)
            .ToList();
    }

    public async Task<int> CountPendingAsync(
        CancellationToken cancellationToken = default)
    {
        return await GetPendingQuery()
            .CountAsync(cancellationToken);
    }

    // Thống kê toàn bộ dữ liệu đang chờ chuẩn hóa.
    public async Task<LocationNormalizationSummaryDto> GetSummaryAsync(
        CancellationToken cancellationToken = default)
    {
        var locations = await GetPendingQuery()
            .OrderBy(x => x.LocationId)
            .ToListAsync(cancellationToken);

        var results = locations
            .Select(ToPreviewDto)
            .ToList();

        var summary = new LocationNormalizationSummaryDto
        {
            TotalPending = results.Count,

            HighCount = results.Count(x => x.Confidence == "High"),

            MediumCount = results.Count(x => x.Confidence == "Medium"),

            LowCount = results.Count(x => x.Confidence == "Low"),

            NoneCount = results.Count(x => x.Confidence == "None"),

            UnidentifiedCount = results.Count(x =>
                x.Confidence == "None"),

            MultiProvinceCount = results.Count(IsMultiProvince)
        };

        summary.ProvinceCounts = results
            .Where(x => !string.IsNullOrWhiteSpace(x.SuggestedProvince))
            .GroupBy(
                x => x.SuggestedProvince!,
                StringComparer.OrdinalIgnoreCase)
            .Select(group => new ProvinceNormalizationCountDto
            {
                Province = group.Key,
                Count = group.Count()
            })
            .OrderByDescending(x => x.Count)
            .ThenBy(x => x.Province)
            .ToList();

        return summary;
    }

    // Lấy danh sách cần kiểm tra theo loại.
    public async Task<List<LocationNormalizationPreviewDto>> GetReviewAsync(
        string type,
        int page = 1,
        int pageSize = 100,
        CancellationToken cancellationToken = default)
    {
        page = Math.Max(page, 1);
        pageSize = Math.Clamp(pageSize, 1, 200);

        var locations = await GetPendingQuery()
            .OrderBy(x => x.LocationId)
            .ToListAsync(cancellationToken);

        var results = locations
            .Select(ToPreviewDto);

        IEnumerable<LocationNormalizationPreviewDto> filtered = type
            .Trim()
            .ToLowerInvariant() switch
        {
            "unidentified" => results.Where(x =>
                x.Confidence == "None"),

            "multi-province" => results.Where(IsMultiProvince),

            "low" => results.Where(x =>
                x.Confidence == "Low"),

            _ => Enumerable.Empty<LocationNormalizationPreviewDto>()
        };

        return filtered
            .OrderBy(x => x.LocationId)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();
    }

    private static LocationNormalizationPreviewDto ToPreviewDto(
       Location location)
    {
        var suggestion = DetectProvince(location.Address);

        return new LocationNormalizationPreviewDto
        {
            LocationId = location.LocationId,
            LocationCode = location.LocationCode,
            LocationName = location.LocationName,
            OriginalAddress = location.Address,
            CurrentProvince = location.Province,
            CurrentWard = location.Ward,
            SuggestedProvince = suggestion.Province,
            SuggestedWard = null,
            Confidence = suggestion.Confidence,
            Reason = suggestion.Reason,
            ReviewStatus = "Pending"
        };
    }

    private static bool IsMultiProvince(
        LocationNormalizationPreviewDto item)
    {
        return item.Confidence == "Low" &&
               item.Reason.Contains(
                   "nhiều tỉnh/thành",
                   StringComparison.OrdinalIgnoreCase);
    }




    private static ProvinceSuggestion DetectProvince(string? address)
    {
        if (string.IsNullOrWhiteSpace(address))
        {
            return new ProvinceSuggestion(
                null,
                "None",
                "Địa chỉ trống.");
        }

        var segments = address
            .Replace(" - ", ",")
            .Replace(" – ", ",")
            .Replace(" — ", ",")
            .Split(
                [',', ';', '|', '\n', '\r'],
                StringSplitOptions.RemoveEmptyEntries |
                StringSplitOptions.TrimEntries)
            .Select(Normalize)
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .ToList();

        if (segments.Count == 0)
        {
            return new ProvinceSuggestion(
                null,
                "None",
                "Không tìm thấy thành phần địa chỉ hợp lệ.");
        }

        // Bước 1: Tìm tỉnh có tiền tố hành chính rõ ràng.
        var explicitCandidates = new List<string>();

        foreach (var segment in segments)
        {
            foreach (var alias in AllAliases)
            {
                if (IsExplicitProvinceSegment(segment, alias.Alias))
                {
                    explicitCandidates.Add(alias.Province);
                }
            }
        }

        var explicitProvinces = explicitCandidates
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (explicitProvinces.Count > 1)
        {
            return new ProvinceSuggestion(
                null,
                "Low",
                "Địa chỉ có dấu hiệu thuộc nhiều tỉnh/thành khác nhau: " +
                string.Join(", ", explicitProvinces) +
                ". Cần kiểm tra thủ công.");
        }

        if (explicitProvinces.Count == 1)
        {
            return new ProvinceSuggestion(
                explicitProvinces[0],
                "High",
                "Nhận diện tỉnh/thành bằng tiền tố hành chính rõ ràng.");
        }

        // Bước 2: Chỉ xét thành phần cuối địa chỉ.
        var lastSegment = segments[^1];

        var finalCandidates = AllAliases
            .Where(x =>
                string.Equals(
                    lastSegment,
                    x.Alias,
                    StringComparison.Ordinal) ||
                lastSegment.EndsWith(
                    " " + x.Alias,
                    StringComparison.Ordinal))
            .Select(x => x.Province)
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (finalCandidates.Count > 1)
        {
            return new ProvinceSuggestion(
                null,
                "Low",
                "Thành phần cuối có nhiều cách nhận diện tỉnh/thành. " +
                "Cần kiểm tra thủ công.");
        }

        if (finalCandidates.Count == 1)
        {
            return new ProvinceSuggestion(
                finalCandidates[0],
                "Medium",
                "Tên tỉnh/thành được nhận diện ở cuối địa chỉ; cần kiểm tra thêm.");
        }

        return new ProvinceSuggestion(
            null,
            "None",
            "Không tìm thấy tên tỉnh/thành có đủ căn cứ trong địa chỉ.");
    }







    private static bool IsExplicitProvinceSegment(
        string segment,
        string province)
    {
        if (string.IsNullOrWhiteSpace(segment) ||
            string.IsNullOrWhiteSpace(province))
        {
            return false;
        }

        // Chỉ chấp nhận tên tỉnh có tiền tố hành chính rõ ràng.
        string[] prefixes =
        [
            "tinh",
        "thanh pho",
        "tp"
        ];

        foreach (var prefix in prefixes)
        {
            // Ví dụ: "tinh ha giang"
            if (string.Equals(
                segment,
                $"{prefix} {province}",
                StringComparison.Ordinal))
            {
                return true;
            }

            // Ví dụ: "huyen vi xuyen tinh ha giang"
            if (segment.EndsWith(
                $" {prefix} {province}",
                StringComparison.Ordinal))
            {
                return true;
            }
        }

        return false;
    }


    private static string Normalize(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            return string.Empty;
        }

        // Chuẩn hóa Unicode nhưng GIỮ dấu tiếng Việt.
        var normalized = value
            .Normalize(NormalizationForm.FormC)
            .ToLowerInvariant();

        var builder = new StringBuilder();

        foreach (var character in normalized)
        {
            if (char.IsLetterOrDigit(character))
            {
                builder.Append(character);
            }
            else
            {
                builder.Append(' ');
            }
        }

        return string.Join(
            " ",
            builder.ToString()
                .Split(
                    ' ',
                    StringSplitOptions.RemoveEmptyEntries));
    }

    private sealed record ProvinceCandidate(
        string Province,
        bool IsExplicit);

    private sealed record ProvinceSuggestion(
        string? Province,
        string Confidence,
        string Reason);
}
