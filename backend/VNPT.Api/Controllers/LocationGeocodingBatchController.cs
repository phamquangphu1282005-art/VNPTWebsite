
using System.Globalization;
using System.Text;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Api.Services;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/location-geocoding")]
public class LocationGeocodingBatchController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    private readonly GeoapifyGeocodingService _geocoding;
    private readonly IWebHostEnvironment _environment;

    public LocationGeocodingBatchController(
        ApplicationDbContext context,
        GeoapifyGeocodingService geocoding,
        IWebHostEnvironment environment)
    {
        _context = context;
        _geocoding = geocoding;
        _environment = environment;
    }

    // POST api/location-geocoding/run?take=50&delayMs=1200
    [HttpPost("run")]
    public async Task<IActionResult> Run(
        [FromQuery] int take = 50,
        [FromQuery] int delayMs = 1200,
        CancellationToken cancellationToken = default)
    {
        if (!_environment.IsDevelopment())
            return NotFound();

        take = Math.Clamp(take, 1, 100);
        delayMs = Math.Clamp(delayMs, 500, 10000);

        var locations = await _context.Locations
            .AsNoTracking()
            .Where(x =>
                x.LocationCode.StartsWith("VNPT-API-") &&
                (!x.Latitude.HasValue || !x.Longitude.HasValue))
            .Select(x => new
            {
                x.LocationId,
                x.Address,
                x.Province
            })
            .ToListAsync(cancellationToken);

        var allJobs = locations
     .Select(x => new
     {
         x.LocationId,
         Query = BuildQuery(x.Address, x.Province)
     })
     .Where(x => !string.IsNullOrWhiteSpace(x.Query))
     .GroupBy(x => NormalizeKey(x.Query))
     .Select(g => (
         Key: g.Key,
         Query: g.First().Query,
         LocationIds: g.Select(x => x.LocationId).ToList()
     ))
     .OrderBy(x => x.LocationIds.Min())
     .ToList();

        var jobs = new List<(
            string Key,
            string Query,
            List<int> LocationIds
        )>();

        foreach (var job in allJobs)
        {
            if (await _geocoding.GetCachedResultAsync(
             job.Query, cancellationToken) is not null)
            {
                continue;
            }

            jobs.Add(job);

            if (jobs.Count >= take)
                break;
        }
        var processed = 0;
        var cacheHits = 0;
        var found = 0;
        var notFound = 0;

        foreach (var job in jobs)
        {
            cancellationToken.ThrowIfCancellationRequested();

            try
            {
                var result = await _geocoding.SearchAsync(
                    job.Query,
                    cancellationToken);

                processed++;

                if (result.FromCache)
                    cacheHits++;

                if (result.Success)
                    found++;
                else
                    notFound++;
            }
            catch (HttpRequestException ex)
            {
                return StatusCode(502, new
                {
                    message = "Geoapify gặp lỗi. Các địa chỉ đã xử lý vẫn được lưu cache.",
                    error = ex.Message,
                    processed,
                    cacheHits,
                    found,
                    notFound,
                    remainingInThisBatch = jobs.Count - processed
                });
            }

            if (processed < jobs.Count)
            {
                await Task.Delay(delayMs, cancellationToken);
            }
        }

        var remaining = await _context.Locations
            .CountAsync(x =>
                x.LocationCode.StartsWith("VNPT-API-") &&
                (!x.Latitude.HasValue || !x.Longitude.HasValue),
                cancellationToken);

        return Ok(new
        {
            message = "Hoàn thành lượt geocoding batch. Chưa cập nhật database.",
            uniqueAddressesProcessed = processed,
            cacheHits,
            found,
            notFound,
            remainingLocationsWithoutCoordinates = remaining,
            cacheFile = "App_Data/geocode-cache.jsonl"
        });
    }

    // GET api/location-geocoding/status
    [HttpGet("status")]
    public async Task<IActionResult> Status(
        CancellationToken cancellationToken)
    {
        if (!_environment.IsDevelopment())
            return NotFound();

        var total = await _context.Locations.CountAsync(
            x => x.LocationCode.StartsWith("VNPT-API-"),
            cancellationToken);

        var missing = await _context.Locations.CountAsync(
            x => x.LocationCode.StartsWith("VNPT-API-") &&
                 (!x.Latitude.HasValue || !x.Longitude.HasValue),
            cancellationToken);

        var cachePath = Path.Combine(
            _environment.ContentRootPath,
            "App_Data",
            "geocode-cache.jsonl");

        var cacheLines = System.IO.File.Exists(cachePath)
            ? System.IO.File.ReadLines(cachePath)
                .Count(x => !string.IsNullOrWhiteSpace(x))
            : 0;

        return Ok(new
        {
            totalImportedLocations = total,
            locationsMissingCoordinates = missing,
            cacheEntries = cacheLines,
            cacheFileExists = System.IO.File.Exists(cachePath)
        });
    }
    // GET api/location-geocoding/preview-update
    [HttpGet("preview-update")]
    public async Task<IActionResult> PreviewUpdate(
        CancellationToken cancellationToken)
    {
        if (!_environment.IsDevelopment())
            return NotFound();

        var matches = await GetApprovedMatchesAsync(cancellationToken);

        return Ok(new
        {
            message = "Kết quả kiểm tra cache, chưa cập nhật database.",
            safeToUpdate = matches.Count,
            samples = matches.Take(20)
        });
    }

    // POST api/location-geocoding/apply
    [HttpPost("apply")]
    public async Task<IActionResult> Apply(
        CancellationToken cancellationToken)
    {
        if (!_environment.IsDevelopment())
            return NotFound();

        var matches = await GetApprovedMatchesAsync(cancellationToken);

        if (matches.Count == 0)
        {
            return Ok(new
            {
                message = "Không có địa điểm nào đủ điều kiện cập nhật an toàn.",
                updated = 0
            });
        }

        var ids = matches.Select(x => x.LocationId).ToList();

        var locations = await _context.Locations
            .Where(x =>
                ids.Contains(x.LocationId) &&
                x.LocationCode.StartsWith("VNPT-API-") &&
                !x.Latitude.HasValue &&
                !x.Longitude.HasValue)
            .ToListAsync(cancellationToken);

        var matchLookup = matches.ToDictionary(x => x.LocationId);

        foreach (var location in locations)
        {
            if (!matchLookup.TryGetValue(location.LocationId, out var match))
                continue;

            location.Latitude = match.Latitude;
            location.Longitude = match.Longitude;
            location.UpdatedAt = DateTime.UtcNow;
        }

        await _context.SaveChangesAsync(cancellationToken);

        return Ok(new
        {
            message = "Đã cập nhật tọa độ đạt điều kiện.",
            updated = locations.Count
        });
    }

    private async Task<List<GeocodingApprovedMatch>> GetApprovedMatchesAsync(
        CancellationToken cancellationToken)
    {
        var locations = await _context.Locations
            .AsNoTracking()
            .Where(x =>
                x.LocationCode.StartsWith("VNPT-API-") &&
                (!x.Latitude.HasValue || !x.Longitude.HasValue))
            .Select(x => new
            {
                x.LocationId,
                x.Address,
                x.Province
            })
            .ToListAsync(cancellationToken);

        var matches = new List<GeocodingApprovedMatch>();

        var jobs = locations
            .Select(x => new
            {
                x.LocationId,
                x.Address,
                Query = BuildQuery(x.Address, x.Province)
            })
            .Where(x => !string.IsNullOrWhiteSpace(x.Query))
            .ToList();

        foreach (var job in jobs)
        {
            var cached = await _geocoding.GetCachedResultAsync(
                job.Query, cancellationToken);

            if (cached == null || !cached.Success)
                continue;

            var candidate = cached.Candidates
                .Where(x => IsSafeCandidate(job.Address, x))
                .OrderByDescending(x => x.Confidence ?? 0)
                .FirstOrDefault();

            if (candidate == null)
                continue;

            matches.Add(new GeocodingApprovedMatch(
                job.LocationId,
                candidate.Latitude,
                candidate.Longitude,
                job.Address,
                candidate.Formatted ?? ""
            ));
        }

        return matches;
    }

    private static bool IsSafeCandidate(
        string address,
        GeoapifyCandidate candidate)
    {
        if (candidate.Confidence == null ||
            candidate.Confidence.Value < 0.5)
            return false;

        var source = NormalizeText(address);
        var street = NormalizeText(candidate.Street ?? "");

        if (string.IsNullOrWhiteSpace(street) ||
            !source.Contains(street))
            return false;

        var houseNumberMatch = System.Text.RegularExpressions.Regex.Match(
            address,
            @"(?:^\s*(?:Số\s*)?(\d+[A-Za-z]?)|[, ]Số\s*(\d+[A-Za-z]?))",
            System.Text.RegularExpressions.RegexOptions.IgnoreCase);

        var inputHouseNumber = houseNumberMatch.Success
            ? houseNumberMatch.Groups[1].Success
                ? houseNumberMatch.Groups[1].Value
                : houseNumberMatch.Groups[2].Value
            : null;

        if (!string.IsNullOrWhiteSpace(inputHouseNumber))
        {
            if (!string.Equals(
                inputHouseNumber,
                candidate.HouseNumber?.Trim(),
                StringComparison.OrdinalIgnoreCase))
                return false;
        }
        else if (candidate.Confidence.Value < 0.7)
        {
            return false;
        }

        var locality = new[]
        {
        candidate.City,
        candidate.District,
        candidate.State
    }
        .Where(x => !string.IsNullOrWhiteSpace(x))
        .Select(NormalizeText)
        .ToList();

        if (!locality.Any(x => source.Contains(x)))
            return false;

        return true;
    }

    private static string NormalizeText(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var normalized = value.Trim().ToLowerInvariant()
            .Normalize(System.Text.NormalizationForm.FormD);

        var builder = new System.Text.StringBuilder();

        foreach (var c in normalized)
        {
            if (System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c)
                != System.Globalization.UnicodeCategory.NonSpacingMark)
            {
                builder.Append(c);
            }
        }

        return builder.ToString()
            .Normalize(System.Text.NormalizationForm.FormC);
    }
    private sealed record GeocodingApprovedMatch(
        int LocationId,
        decimal Latitude,
        decimal Longitude,
        string Address,
        string MatchedAddress
    );
    private static string BuildQuery(
      string? address,
      string? province)
    {
        var addressText = address?.Trim() ?? "";

        if (string.IsNullOrWhiteSpace(addressText))
            return "";

        var provinceText = province?.Trim();

        var invalidProvinces = new[]
        {
        "Chưa xác định",
        "Không xác định",
        "Unknown",
        "N/A"
    };

        if (string.IsNullOrWhiteSpace(provinceText) ||
            invalidProvinces.Contains(
                provinceText,
                StringComparer.OrdinalIgnoreCase))
        {
            provinceText = null;
        }

        var parts = new List<string>
    {
        addressText
    };

        if (!string.IsNullOrWhiteSpace(provinceText) &&
            addressText.IndexOf(
                provinceText,
                StringComparison.OrdinalIgnoreCase) < 0)
        {
            parts.Add(provinceText);
        }

        parts.Add("Vietnam");

        return string.Join(", ", parts);
    }
    private static string NormalizeKey(string value)
    {
        return string.Join(
            " ",
            value.Trim()
                .ToLowerInvariant()
                .Split(
                    (char[]?)null,
                    StringSplitOptions.RemoveEmptyEntries));
    }
}
