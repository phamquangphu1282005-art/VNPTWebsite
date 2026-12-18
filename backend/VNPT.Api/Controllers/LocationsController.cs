using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Application.Interfaces;
using VNPT.Infrastructure.Data;
using System.Globalization;
using System.Text;
using Microsoft.VisualBasic.FileIO;
namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class LocationsController : ControllerBase
{
    private readonly ILocationQueryService _locationQueryService;
    private readonly ApplicationDbContext _context;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    public LocationsController(
        ILocationQueryService locationQueryService,
        ApplicationDbContext context,
        IHttpClientFactory httpClientFactory,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        _locationQueryService = locationQueryService;
        _context = context;
        _httpClientFactory = httpClientFactory;
        _configuration = configuration;
        _environment = environment;
    }

    // GET: api/locations
    [HttpGet]
    public async Task<IActionResult> GetLocations(
     [FromQuery] string? keyword,
     [FromQuery] string? province,
     [FromQuery] string? district,
     [FromQuery] string? ward,
     [FromQuery] int page = 1,
     [FromQuery] int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 5000);

        var locations = await _locationQueryService.GetLocationsAsync(
            keyword,
            province,
            district,
            ward);

        var totalCount = locations.Count;

        var items = locations
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .ToList();

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(
                totalCount / (double)pageSize)
        });
    }

    // GET: api/locations/provinces
    [HttpGet("provinces")]
    public async Task<IActionResult> GetProvinces()
    {
        var provinces = await _locationQueryService.GetProvincesAsync();

        return Ok(provinces);
    }

    // GET: api/locations/geocode-preview/1
    // Chỉ xem trước tọa độ, không lưu database.
    // Chỉ cho phép chạy trong môi trường Development

    [HttpGet("geocode-preview/{id:int}")]
    public async Task<IActionResult> GeocodePreview(int id)
    {
        if (!_environment.IsDevelopment())
        {
            return NotFound();
        }

        var apiKey = _configuration["Geoapify:ApiKey"];

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            return StatusCode(500, new
            {
                message = "Chua cau hinh Geoapify:ApiKey."
            });
        }

        var location = await _context.Locations
            .AsNoTracking()
            .FirstOrDefaultAsync(x =>
                x.LocationId == id &&
                x.IsActive);

        if (location == null)
        {
            return NotFound(new
            {
                message = $"Khong tim thay diem giao dich ID {id}."
            });
        }

        // Khong ghi de toa do da co.
        if (location.Latitude.HasValue &&
            location.Longitude.HasValue)
        {
            return Ok(new
            {
                found = true,
                location.LocationId,
                location.LocationCode,
                location.LocationName,
                location.Address,
                latitude = location.Latitude,
                longitude = location.Longitude,
                savedToDatabase = true,
                message = "Diem giao dich da co toa do trong database."
            });
        }

        // Chuan hoa chuoi de so sanh ten tinh/thanh.
        static string NormalizeText(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
                return string.Empty;

            value = value
                .Replace('đ', 'd')
                .Replace('Đ', 'D');

            var normalized = value
                .Normalize(NormalizationForm.FormD)
                .ToLowerInvariant();

            return string.Concat(normalized.Where(c =>
                CharUnicodeInfo.GetUnicodeCategory(c)
                    != UnicodeCategory.NonSpacingMark &&
                (char.IsLetterOrDigit(c) || char.IsWhiteSpace(c))
            )).Trim();
        }

        static string NormalizeProvince(string? value)
        {
            var result = NormalizeText(value);

            string[] prefixes =
            {
            "tinh ",
            "thanh pho ",
            "tp "
        };

            foreach (var prefix in prefixes)
            {
                if (result.StartsWith(prefix))
                {
                    result = result[prefix.Length..].Trim();
                    break;
                }
            }

            return result;
        }

        static string? ReadString(
            JsonElement element,
            string property)
        {
            return element.TryGetProperty(property, out var value) &&
                   value.ValueKind == JsonValueKind.String
                ? value.GetString()
                : null;
        }

        var expectedProvince = NormalizeProvince(location.Province);

        var invalidProvinceValues = new[]
        {
    "",
    "chua xac dinh",
    "khong xac dinh",
    "unknown",
    "n a"
};

        if (invalidProvinceValues.Contains(expectedProvince))
        {
            var addressParts = (location.Address ?? "")
                .Split(',', StringSplitOptions.RemoveEmptyEntries)
                .Select(x => x.Trim())
                .ToList();

            // Ưu tiên thành phần có tiền tố tỉnh.
            var provincePart = addressParts
                .LastOrDefault(x =>
                    NormalizeText(x).StartsWith("tinh "));

            // Nếu không có, thử thành phố.
            provincePart ??= addressParts
                .LastOrDefault(x =>
                    NormalizeText(x).StartsWith("thanh pho ") ||
                    NormalizeText(x).StartsWith("tp "));

            expectedProvince = NormalizeProvince(provincePart);
        }

        if (string.IsNullOrWhiteSpace(expectedProvince))
        {
            return BadRequest(new
            {
                message = "Khong xac dinh duoc tinh/thanh cua diem giao dich."
            });
        }

        // Chi tim theo dia chi goc, tranh nham ten ma diem.
        var searchText =
            $"{location.Address}, {location.Province}, Viet Nam";

        var url =
            "https://api.geoapify.com/v1/geocode/search" +
            $"?text={Uri.EscapeDataString(searchText)}" +
            "&filter=countrycode:vn" +
            "&format=json" +
            "&limit=10" +
            "&lang=vi" +
            $"&apiKey={Uri.EscapeDataString(apiKey)}";

        try
        {
            var client = _httpClientFactory.CreateClient();

            using var response = await client.GetAsync(url);

            if (!response.IsSuccessStatusCode)
            {
                return StatusCode((int)response.StatusCode, new
                {
                    message = "Geoapify tra ve loi.",
                    statusCode = (int)response.StatusCode
                });
            }

            await using var stream =
                await response.Content.ReadAsStreamAsync();

            using var document =
                await JsonDocument.ParseAsync(stream);

            if (!document.RootElement.TryGetProperty(
                    "results", out var results) ||
                results.ValueKind != JsonValueKind.Array ||
                results.GetArrayLength() == 0)
            {
                return Ok(new
                {
                    found = false,
                    location.LocationId,
                    location.LocationCode,
                    location.LocationName,
                    location.Address,
                    expectedProvince,
                    candidates = Array.Empty<object>(),
                    savedToDatabase = false,
                    message = "Geoapify khong tim thay ket qua."
                });
            }

            var candidates = new List<object>();

            object? selectedCandidate = null;
            bool selectedProvinceMatched = false;
            double selectedConfidence = 0;

            foreach (var result in results.EnumerateArray())
            {
                if (!result.TryGetProperty("lat", out var latElement) ||
                    !latElement.TryGetDouble(out var lat) ||
                    !result.TryGetProperty("lon", out var lonElement) ||
                    !lonElement.TryGetDouble(out var lon))
                {
                    continue;
                }

                var formatted = ReadString(result, "formatted");
                var state = ReadString(result, "state");
                var city = ReadString(result, "city");
                var county = ReadString(result, "county");
                var district = ReadString(result, "district");
                var street = ReadString(result, "street");
                var resultType = ReadString(result, "result_type");

                double? confidence = null;

                if (result.TryGetProperty("rank", out var rank) &&
                    rank.TryGetProperty(
                        "confidence", out var confidenceElement) &&
                    confidenceElement.TryGetDouble(out var confidenceValue))
                {
                    confidence = confidenceValue;
                }

                // Chi chap nhan khi thong tin tra ve co bang chung
                // chua dung tinh/thanh can tim.
                var provinceEvidence = NormalizeText(
                    string.Join(" ",
                        new[]
                        {
                        state,
                        city,
                        county,
                        district,
                        formatted
                        }.Where(x => !string.IsNullOrWhiteSpace(x)))
                );

                var provinceMatched =
    !string.IsNullOrWhiteSpace(expectedProvince) &&
    provinceEvidence.Contains(expectedProvince);

                // Tach dia chi goc thanh cac thanh phan de doi chieu.
                var sourceAddressParts = (location.Address ?? "")
                    .Split(',', StringSplitOptions.RemoveEmptyEntries)
                    .Select(x => NormalizeText(x))
                    .Where(x => !string.IsNullOrWhiteSpace(x))
                    .ToList();

                var normalizedFormatted = NormalizeText(formatted);
                var normalizedStreet = NormalizeText(street);
                var normalizedCity = NormalizeText(city);

                // Kiem tra ten duong co xuat hien trong dia chi goc khong.
                var streetMatched =
                    !string.IsNullOrWhiteSpace(normalizedStreet) &&
                    sourceAddressParts.Any(x =>
                        x.Contains(normalizedStreet) ||
                        normalizedStreet.Contains(x));

                // Kiem tra thanh pho.
                var cityMatched =
                    !string.IsNullOrWhiteSpace(normalizedCity) &&
                    sourceAddressParts.Any(x =>
                        x.Contains(normalizedCity) ||
                        normalizedCity.Contains(x));

                // Dem cac thanh phan dia chi co dau vet trong ket qua.
                var matchedAddressParts = sourceAddressParts
                    .Where(part =>
                        part.Length >= 5 &&
                        normalizedFormatted.Contains(part))
                    .Distinct()
                    .ToList();

                var addressMatchCount = matchedAddressParts.Count;

                // Giu nguyen nguong confidence, khong tu dong ha nguong.
                var safeForReview =
                    provinceMatched &&
                    confidence.HasValue &&
                    confidence.Value >= 0.75;

                var candidate = new
                {
                    latitude = lat,
                    longitude = lon,
                    confidence,
                    resultType,
                    formatted,
                    state,
                    city,
                    county,
                    district,
                    street,
                    provinceMatched,
                    streetMatched,
                    cityMatched,
                    addressMatchCount,
                    matchedAddressParts,
                    safeForReview
                };

                candidates.Add(candidate);

                if (safeForReview &&
    confidence is double selectedConfidenceValue &&
    (!selectedProvinceMatched ||
     selectedConfidenceValue > selectedConfidence))
                {
                    selectedCandidate = candidate;
                    selectedProvinceMatched = true;
                    selectedConfidence = selectedConfidenceValue;
                }
            }

            return Ok(new
            {
                found = selectedCandidate != null,
                location.LocationId,
                location.LocationCode,
                location.LocationName,
                location.Address,

                expectedProvince,

                selectedCandidate,
                candidates,

                databaseLatitude = location.Latitude,
                databaseLongitude = location.Longitude,

                savedToDatabase = false,

                message = selectedCandidate != null
                    ? "Tim thay ung vien khop tinh/thanh va co do tin cay tu 0.75. Van can kiem tra thu cong truoc khi luu."
                    : "Khong co ket qua nao du dieu kien khop tinh/thanh va do tin cay. Khong duoc tu dong luu."
            });
        }
        catch (HttpRequestException)
        {
            return StatusCode(502, new
            {
                message = "Khong ket noi duoc toi Geoapify."
            });
        }
        catch (JsonException)
        {
            return StatusCode(502, new
            {
                message = "Khong doc duoc du lieu tra ve tu Geoapify."
            });
        }
    }

    [HttpGet("wards")]
    public IActionResult GetWards([FromQuery] string province)
    {
        if (string.IsNullOrWhiteSpace(province))
            return BadRequest("Vui lòng chọn tỉnh/thành phố.");

        var csvPath = FindAdministrativeCsv();

        if (csvPath == null)
            return StatusCode(500, "Không tìm thấy file xa.csv.");

        static string NormalizeProvince(string? value)
        {
            if (string.IsNullOrWhiteSpace(value))
                return string.Empty;

            var normalized = value
                .Replace('đ', 'd')
                .Replace('Đ', 'D')
                .Normalize(NormalizationForm.FormD)
                .ToLowerInvariant();

            normalized = string.Concat(normalized.Where(c =>
                CharUnicodeInfo.GetUnicodeCategory(c) !=
                UnicodeCategory.NonSpacingMark));

            normalized = string.Join(" ",
                normalized.Split(' ', StringSplitOptions.RemoveEmptyEntries));

            string[] prefixes = { "thanh pho ", "tinh ", "tp " };

            foreach (var prefix in prefixes)
            {
                if (normalized.StartsWith(prefix))
                {
                    normalized = normalized[prefix.Length..].Trim();
                    break;
                }
            }

            return normalized;
        }

        try
        {
            var selectedProvince = NormalizeProvince(province);
            var wards = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

            using var parser = new TextFieldParser(csvPath, Encoding.UTF8);

            parser.TextFieldType = FieldType.Delimited;
            parser.SetDelimiters(",");
            parser.HasFieldsEnclosedInQuotes = true;
            parser.TrimWhiteSpace = true;

            var headers = parser.ReadFields();

            if (headers == null)
                return StatusCode(500, "File CSV không có tiêu đề.");

            var nameIndex = Array.FindIndex(headers,
                x => x.Equals("ten", StringComparison.OrdinalIgnoreCase));

            var provinceIndex = Array.FindIndex(headers,
                x => x.Equals("ten_tinh", StringComparison.OrdinalIgnoreCase));

            if (nameIndex < 0 || provinceIndex < 0)
                return StatusCode(500, "File CSV thiếu cột ten hoặc ten_tinh.");

            while (!parser.EndOfData)
            {
                var fields = parser.ReadFields();

                if (fields == null ||
                    fields.Length <= Math.Max(nameIndex, provinceIndex))
                    continue;

                var wardName = fields[nameIndex]?.Trim();
                var provinceName = fields[provinceIndex]?.Trim();

                if (!string.IsNullOrWhiteSpace(wardName) &&
                    NormalizeProvince(provinceName) == selectedProvince)
                {
                    wards.Add(wardName);
                }
            }

            return Ok(wards.OrderBy(x => x).ToList());
        }
        catch (Exception)
        {
            return StatusCode(500, "Không đọc được dữ liệu xã/phường.");
        }
    }

    private static string? FindAdministrativeCsv()
    {
        var starts = new[]
        {
            Directory.GetCurrentDirectory(),
            AppContext.BaseDirectory
        };

        foreach (var start in starts)
        {
            var directory = new DirectoryInfo(start);

            while (directory != null)
            {
                var path = Path.Combine(
                    directory.FullName,
                    "Data",
                    "Administrative",
                    "xa.csv");

                if (System.IO.File.Exists(path))
                    return path;

                directory = directory.Parent;
            }
        }

        return null;
    }


}