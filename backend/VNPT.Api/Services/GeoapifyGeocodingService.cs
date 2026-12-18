
using System.Collections.Concurrent;
using System.Text;
using System.Text.Json;

namespace VNPT.Api.Services;

public sealed class GeoapifyGeocodingService
{
    private readonly HttpClient _httpClient;
    private readonly IConfiguration _configuration;
    private readonly IWebHostEnvironment _environment;

    private static readonly SemaphoreSlim CacheLock = new(1, 1);

    private readonly ConcurrentDictionary<string, GeoapifySearchResult>
        _cache = new(StringComparer.OrdinalIgnoreCase);

    private bool _cacheLoaded;

    private string CacheFilePath =>
        Path.Combine(
            _environment.ContentRootPath,
            "App_Data",
            "geocode-cache.jsonl");

    public GeoapifyGeocodingService(
        HttpClient httpClient,
        IConfiguration configuration,
        IWebHostEnvironment environment)
    {
        _httpClient = httpClient;
        _configuration = configuration;
        _environment = environment;
    }

    public async Task<GeoapifySearchResult> SearchAsync(
        string address,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(address))
        {
            throw new ArgumentException("Dia chi khong duoc de trong.");
        }

        await LoadCacheAsync(cancellationToken);

        var query = address.Trim();
        var cacheKey = NormalizeKey(query);

        if (_cache.TryGetValue(cacheKey, out var cached))
        {
            return cached with { FromCache = true };
        }

        var apiKey = _configuration["Geoapify:ApiKey"];

        if (string.IsNullOrWhiteSpace(apiKey))
        {
            throw new InvalidOperationException(
                "Chua cau hinh Geoapify:ApiKey.");
        }

        var url =
            "https://api.geoapify.com/v1/geocode/search" +
            $"?text={Uri.EscapeDataString(query)}" +
            "&filter=countrycode:vn" +
            "&format=json" +
            "&limit=5" +
            "&lang=vi" +
            $"&apiKey={Uri.EscapeDataString(apiKey)}";

        using var response = await _httpClient.GetAsync(
            url,
            cancellationToken);

        response.EnsureSuccessStatusCode();

        await using var stream =
            await response.Content.ReadAsStreamAsync(cancellationToken);

        using var document = await JsonDocument.ParseAsync(
            stream,
            cancellationToken: cancellationToken);

        var candidates = new List<GeoapifyCandidate>();

        if (document.RootElement.TryGetProperty(
                "results", out var results) &&
            results.ValueKind == JsonValueKind.Array)
        {
            foreach (var item in results.EnumerateArray())
            {
                if (!item.TryGetProperty("lat", out var latElement) ||
                    !latElement.TryGetDecimal(out var latitude) ||
                    !item.TryGetProperty("lon", out var lonElement) ||
                    !lonElement.TryGetDecimal(out var longitude))
                {
                    continue;
                }

                double? confidence = null;

                if (item.TryGetProperty("rank", out var rank) &&
                    rank.TryGetProperty(
                        "confidence", out var confidenceElement) &&
                    confidenceElement.TryGetDouble(out var value))
                {
                    confidence = value;
                }

                candidates.Add(new GeoapifyCandidate(
                    Latitude: latitude,
                    Longitude: longitude,
                    Confidence: confidence,
                    ResultType: ReadString(item, "result_type"),
                    Formatted: ReadString(item, "formatted"),
                    HouseNumber: ReadString(item, "housenumber"),
                    Street: ReadString(item, "street"),
                    Suburb: ReadString(item, "suburb"),
                    District: ReadString(item, "district"),
                    City: ReadString(item, "city"),
                    County: ReadString(item, "county"),
                    State: ReadString(item, "state")
                ));
            }
        }

        var result = new GeoapifySearchResult(
            Query: query,
            Success: candidates.Count > 0,
            Candidates: candidates,
            FromCache: false);

        _cache[cacheKey] = result;

        await AppendCacheAsync(cacheKey, result, cancellationToken);

        return result;
    }
    public async Task<GeoapifySearchResult?> GetCachedResultAsync(
      string address,
      CancellationToken cancellationToken = default)
    {
        await LoadCacheAsync(cancellationToken);

        return _cache.TryGetValue(NormalizeKey(address), out var result)
            ? result
            : null;
    }
    private async Task LoadCacheAsync(
        CancellationToken cancellationToken)
    {
        if (_cacheLoaded)
            return;

        await CacheLock.WaitAsync(cancellationToken);

        try
        {
            if (_cacheLoaded)
                return;

            var directory = Path.GetDirectoryName(CacheFilePath)!;
            Directory.CreateDirectory(directory);

            if (File.Exists(CacheFilePath))
            {
                var lines = await File.ReadAllLinesAsync(
                    CacheFilePath,
                    cancellationToken);

                foreach (var line in lines)
                {
                    if (string.IsNullOrWhiteSpace(line))
                        continue;

                    try
                    {
                        var entry =
                            JsonSerializer.Deserialize<GeoapifyCacheEntry>(
                                line);

                        if (entry != null &&
                            !string.IsNullOrWhiteSpace(entry.Key) &&
                            entry.Result != null)
                        {
                            _cache[entry.Key] = entry.Result;
                        }
                    }
                    catch (JsonException)
                    {
                        // Bo qua dong cache loi, khong lam dung ca tien trinh.
                    }
                }
            }

            _cacheLoaded = true;
        }
        finally
        {
            CacheLock.Release();
        }
    }

    private async Task AppendCacheAsync(
        string key,
        GeoapifySearchResult result,
        CancellationToken cancellationToken)
    {
        await CacheLock.WaitAsync(cancellationToken);

        try
        {
            var entry = new GeoapifyCacheEntry(key, result);

            var json = JsonSerializer.Serialize(entry);

            await File.AppendAllTextAsync(
                CacheFilePath,
                json + Environment.NewLine,
                Encoding.UTF8,
                cancellationToken);
        }
        finally
        {
            CacheLock.Release();
        }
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

    private static string? ReadString(
        JsonElement element,
        string property)
    {
        return element.TryGetProperty(property, out var value) &&
               value.ValueKind == JsonValueKind.String
            ? value.GetString()
            : null;
    }
}

public sealed record GeoapifyCandidate(
    decimal Latitude,
    decimal Longitude,
    double? Confidence,
    string? ResultType,
    string? Formatted,
    string? HouseNumber,
    string? Street,
    string? Suburb,
    string? District,
    string? City,
    string? County,
    string? State
);

public sealed record GeoapifySearchResult(
    string Query,
    bool Success,
    List<GeoapifyCandidate> Candidates,
    bool FromCache
);

public sealed record GeoapifyCacheEntry(
    string Key,
    GeoapifySearchResult Result
);
