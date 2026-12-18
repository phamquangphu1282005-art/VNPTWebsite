
using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Text.RegularExpressions;
using VNPT.Application.DTOs;
using VNPT.Application.Interfaces;
using Microsoft.VisualBasic.FileIO;

namespace VNPT.Infrastructure.Services;

public class LocationQueryService : ILocationQueryService
{
    private readonly Lazy<List<LocationDto>> _locations;

    public LocationQueryService()
    {
        _locations = new Lazy<List<LocationDto>>(
            LoadLocations,
            LazyThreadSafetyMode.ExecutionAndPublication);
    }

    public Task<List<LocationDto>> GetLocationsAsync(
        string? keyword = null,
        string? province = null,
        string? district = null,
        string? ward = null)
    {
        IEnumerable<LocationDto> query = _locations.Value;

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var search = keyword.Trim();

            query = query.Where(x =>
                Contains(x.LocationName, search) ||
                Contains(x.LocationCode, search) ||
                Contains(x.Address, search) ||
                Contains(x.PhoneNumber, search));
        }

        if (!string.IsNullOrWhiteSpace(province))
        {
            var value = province.Trim();

            query = query.Where(x =>
                string.Equals(
                    x.Province,
                    value,
                    StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(district))
        {
            var value = district.Trim();

            query = query.Where(x =>
                string.Equals(
                    x.District,
                    value,
                    StringComparison.OrdinalIgnoreCase));
        }

        if (!string.IsNullOrWhiteSpace(ward))
        {
            var value = ward.Trim();

            query = query.Where(x =>
                string.Equals(
                    x.Ward,
                    value,
                    StringComparison.OrdinalIgnoreCase));
        }

        return Task.FromResult(query
            .OrderBy(x => x.Province)
            .ThenBy(x => x.LocationName)
            .ToList());
    }

    public Task<List<string>> GetProvincesAsync()
    {
        var provinces = _locations.Value
            .Where(x => !string.IsNullOrWhiteSpace(x.Province))
            .Select(x => x.Province!.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .OrderBy(x => x)
            .ToList();

        return Task.FromResult(provinces);
    }

    // =========================================================
    // MODELS
    // =========================================================

    private sealed record AdministrativeMapping(
        string OldWard,
        string OldDistrict,
        string OldProvince,
        string NewWard,
        string NewProvince,
        string OldWardKey,
        string OldDistrictKey,
        string OldProvinceKey,
        string NewWardKey,
        string NewProvinceKey
    );

    private sealed record VnptReconciliation(
        string Ward,
        string Province
    );

    private sealed class CurrentWard
    {
        public string Ward { get; set; } = "";
        public string Province { get; set; } = "";
        public string WardKey { get; set; } = "";
        public string ProvinceKey { get; set; } = "";
    }

    private sealed class AdministrativeIndex
    {
        public Dictionary<string, List<AdministrativeMapping>> OldWards { get; } = new();
        public Dictionary<string, List<AdministrativeMapping>> NewWards { get; } = new();
        public Dictionary<string, List<AdministrativeMapping>> OldDistricts { get; } = new();
        public Dictionary<string, List<AdministrativeMapping>> OldProvinces { get; } = new();
        public Dictionary<string, List<AdministrativeMapping>> NewProvinces { get; } = new();

        public Dictionary<string, List<CurrentWard>> CurrentWards { get; } = new();

        public Dictionary<string, VnptReconciliation> VerifiedVnptLocations
        { get; } = new(StringComparer.OrdinalIgnoreCase);

        public Dictionary<string, string> CurrentProvinceNames { get; } = new();

        public int MaxWords { get; set; } = 1;
    }

    private static readonly Lazy<AdministrativeIndex> AdministrativeMappings =
        new(LoadAdministrativeMappings);

    // =========================================================
    // LOAD ALL LOCATIONS
    // =========================================================

    private static List<LocationDto> LoadLocations()
    {
        var filePath = FindDataFile();
        var json = File.ReadAllText(filePath, Encoding.UTF8);

        var stores = JsonSerializer.Deserialize<List<VnptStore>>(
            json,
            new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

        if (stores == null)
        {
            throw new InvalidOperationException(
                "Không đọc được dữ liệu điểm giao dịch VNPT từ JSON.");
        }

        var adminIndex = AdministrativeMappings.Value;
        var locations = new List<LocationDto>(stores.Count);

        foreach (var store in stores)
        {
            var idText = GetIdText(store.Id);

            if (!long.TryParse(idText, out var locationId))
                continue;

            var address = store.Address ?? string.Empty;

            var coordinates = ExtractCoordinates(address);

            var latitude = ReadNullableDecimal(store.Latitude)
                ?? coordinates.Latitude;

            var longitude = ReadNullableDecimal(store.Longitude)
                ?? coordinates.Longitude;

            if (!IsValidCoordinates(latitude, longitude))
            {
                latitude = null;
                longitude = null;
            }

            // Không dùng tên điểm giao dịch để suy luận địa giới.
            // Kết hợp cả tên điểm, địa chỉ và các trường địa giới gốc.

            var sourceText = string.Join(" ", new[]
            {
    store.Name,
    store.Village,
    store.District,
    store.Province,
    address
}.Where(x => !string.IsNullOrWhiteSpace(x)));

            var normalizedSource = NormalizeVietnamese(sourceText);

            string? province;
            string? ward;

            // Ưu tiên dữ liệu V3 đã được kiểm tra với danh mục hiện hành.
            if (adminIndex.VerifiedVnptLocations.TryGetValue(
                idText,
                out var reconciled))
            {
                province = reconciled.Province;
                ward = reconciled.Ward;
            }
            else
            {
                province = ExtractProvince(
                    normalizedSource,
                    store.Province,
                    adminIndex);

                ward = ExtractWard(
                    normalizedSource,
                    province,
                    adminIndex);
            }

            locations.Add(new LocationDto
            {
                LocationId = locationId,
                LocationCode = idText,
                LocationName = store.Name ?? string.Empty,
                Province = province,
                District = EmptyToNull(store.District),
                Ward = ward,
                Address = address,
                PhoneNumber = EmptyToNull(store.Mobile),
                Email = null,
                OpeningHours = EmptyToNull(store.OpeningHours),
                Latitude = latitude,
                Longitude = longitude
            });
        }

        return locations;
    }

    // =========================================================
    // INDEX HELPERS
    // =========================================================

    private static void AddIndex(
        Dictionary<string, List<AdministrativeMapping>> index,
        string key,
        AdministrativeMapping mapping)
    {
        if (string.IsNullOrWhiteSpace(key))
            return;

        if (!index.TryGetValue(key, out var list))
        {
            list = new List<AdministrativeMapping>();
            index[key] = list;
        }

        list.Add(mapping);
    }

    private static void AddCurrentWard(
        AdministrativeIndex index,
        CurrentWard ward)
    {
        if (string.IsNullOrWhiteSpace(ward.WardKey))
            return;

        if (!index.CurrentWards.TryGetValue(ward.WardKey, out var list))
        {
            list = new List<CurrentWard>();
            index.CurrentWards[ward.WardKey] = list;
        }

        if (!list.Any(x =>
            x.Ward.Equals(ward.Ward, StringComparison.OrdinalIgnoreCase) &&
            x.Province.Equals(ward.Province, StringComparison.OrdinalIgnoreCase)))
        {
            list.Add(ward);
        }

        index.CurrentProvinceNames[ward.ProvinceKey] = ward.Province;
    }

    // =========================================================
    // LOAD ADMINISTRATIVE DATA
    // =========================================================

    private static AdministrativeIndex LoadAdministrativeMappings()
    {
        var index = new AdministrativeIndex();

        LoadCurrentWards(index);
        LoadOldNewMappings(index);

        // Phải nạp sau danh mục xã/phường để kiểm tra cặp xã/tỉnh.
        LoadVnptReconciliations(index);

        return index;
    }

    private static void LoadCurrentWards(AdministrativeIndex index)
    {
        var file = FindAdministrativeFile("xa.csv");

        using var parser = new TextFieldParser(file, Encoding.UTF8)
        {
            TextFieldType = FieldType.Delimited,
            HasFieldsEnclosedInQuotes = true,
            TrimWhiteSpace = true
        };

        parser.SetDelimiters(",");

        var headers = parser.ReadFields();

        if (headers == null)
            throw new InvalidOperationException("Không đọc được header xa.csv.");

        int Column(string name) => Array.FindIndex(
            headers,
            x => x.Trim().Equals(
                name,
                StringComparison.OrdinalIgnoreCase));

        int wardCol = Column("ten");
        int provinceCol = Column("ten_tinh");

        if (wardCol < 0 || provinceCol < 0)
            throw new InvalidOperationException(
                "xa.csv thiếu cột ten hoặc ten_tinh.");

        int max = Math.Max(wardCol, provinceCol);

        while (!parser.EndOfData)
        {
            var fields = parser.ReadFields();

            if (fields == null || fields.Length <= max)
                continue;

            var ward = fields[wardCol]?.Trim() ?? "";
            var province = fields[provinceCol]?.Trim() ?? "";

            if (string.IsNullOrWhiteSpace(ward) ||
                string.IsNullOrWhiteSpace(province))
                continue;

            var item = new CurrentWard
            {
                Ward = ward,
                Province = province,
                WardKey = NormalizePlaceKey(ward),
                ProvinceKey = NormalizePlaceKey(province)
            };

            AddCurrentWard(index, item);

            index.MaxWords = Math.Max(
                index.MaxWords,
                WordCount(item.WardKey));
        }
    }

    private static void LoadOldNewMappings(AdministrativeIndex index)
    {
        var file = FindAdministrativeFile("xa-cu-moi.csv");

        using var parser = new TextFieldParser(file, Encoding.UTF8)
        {
            TextFieldType = FieldType.Delimited,
            HasFieldsEnclosedInQuotes = true,
            TrimWhiteSpace = true
        };

        parser.SetDelimiters(",");

        var headers = parser.ReadFields();

        if (headers == null)
            throw new InvalidOperationException(
                "Không đọc được header xa-cu-moi.csv.");

        int Column(string name) => Array.FindIndex(
            headers,
            x => x.Trim().Equals(
                name,
                StringComparison.OrdinalIgnoreCase));

        int oldWardCol = Column("ten_xa_cu");
        int oldDistrictCol = Column("quan_huyen_cu");
        int oldProvinceCol = Column("tinh_cu");
        int newWardCol = Column("ten_xa_moi");
        int newProvinceCol = Column("ten_tinh");

        if (oldWardCol < 0 ||
            oldDistrictCol < 0 ||
            oldProvinceCol < 0 ||
            newWardCol < 0 ||
            newProvinceCol < 0)
        {
            throw new InvalidOperationException(
                "xa-cu-moi.csv thiếu cột địa giới cần thiết.");
        }

        int max = new[]
        {
            oldWardCol,
            oldDistrictCol,
            oldProvinceCol,
            newWardCol,
            newProvinceCol
        }.Max();

        while (!parser.EndOfData)
        {
            var fields = parser.ReadFields();

            if (fields == null || fields.Length <= max)
                continue;

            string ow = fields[oldWardCol]?.Trim() ?? "";
            string od = fields[oldDistrictCol]?.Trim() ?? "";
            string op = fields[oldProvinceCol]?.Trim() ?? "";
            string nw = fields[newWardCol]?.Trim() ?? "";
            string np = fields[newProvinceCol]?.Trim() ?? "";

            if (string.IsNullOrWhiteSpace(ow) ||
                string.IsNullOrWhiteSpace(nw) ||
                string.IsNullOrWhiteSpace(np))
                continue;

            var mapping = new AdministrativeMapping(
                ow,
                od,
                op,
                nw,
                np,
                NormalizePlaceKey(ow),
                NormalizePlaceKey(od),
                NormalizePlaceKey(op),
                NormalizePlaceKey(nw),
                NormalizePlaceKey(np));

            AddIndex(index.OldWards, mapping.OldWardKey, mapping);
            AddIndex(index.NewWards, mapping.NewWardKey, mapping);
            AddIndex(index.OldDistricts, mapping.OldDistrictKey, mapping);
            AddIndex(index.OldProvinces, mapping.OldProvinceKey, mapping);
            AddIndex(index.NewProvinces, mapping.NewProvinceKey, mapping);

            index.MaxWords = Math.Max(
                index.MaxWords,
                new[]
                {
                    WordCount(mapping.OldWardKey),
                    WordCount(mapping.NewWardKey),
                    WordCount(mapping.OldDistrictKey),
                    WordCount(mapping.OldProvinceKey),
                    WordCount(mapping.NewProvinceKey)
                }.Max());
        }
    }

    // =========================================================
    // LOAD VNPT V3 RECONCILIATION
    // =========================================================

    private static void LoadVnptReconciliations(
        AdministrativeIndex index)
    {
        var file = FindAdministrativeFile(
            "vnpt-doi-chieu-dia-chi-v3.csv");

        // Chỉ nhận đúng cặp xã/phường + tỉnh tồn tại trong xa.csv.
        var validPairs = index.CurrentWards.Values
            .SelectMany(x => x)
            .Select(x => $"{x.WardKey}|{x.ProvinceKey}")
            .ToHashSet(StringComparer.OrdinalIgnoreCase);

        using var parser = new TextFieldParser(file, Encoding.UTF8)
        {
            TextFieldType = FieldType.Delimited,
            HasFieldsEnclosedInQuotes = true,
            TrimWhiteSpace = true
        };

        parser.SetDelimiters(",");

        var headers = parser.ReadFields();

        if (headers == null)
            throw new InvalidOperationException(
                "Không đọc được header vnpt-doi-chieu-dia-chi-v3.csv.");

        int Column(string name) => Array.FindIndex(
            headers,
            x => x.Trim().Equals(
                name,
                StringComparison.OrdinalIgnoreCase));

        int idCol = Column("VNPT_ID");
        int wardCol = Column("XaMoiDuKien");
        int provinceCol = Column("TinhMoi");
        int statusCol = Column("TrangThai");

        if (idCol < 0 || wardCol < 0 ||
            provinceCol < 0 || statusCol < 0)
        {
            throw new InvalidOperationException(
                "File V3 thiếu cột VNPT_ID, XaMoiDuKien, TinhMoi hoặc TrangThai.");
        }

        int max = new[] { idCol, wardCol, provinceCol, statusCol }.Max();

        while (!parser.EndOfData)
        {
            var fields = parser.ReadFields();

            if (fields == null || fields.Length <= max)
                continue;

            var id = fields[idCol]?.Trim() ?? "";
            var ward = fields[wardCol]?.Trim() ?? "";
            var province = fields[provinceCol]?.Trim() ?? "";
            var status = fields[statusCol]?.Trim() ?? "";

            if (!status.Equals(
                    "Ghep theo 3 cap",
                    StringComparison.OrdinalIgnoreCase) ||
                string.IsNullOrWhiteSpace(id) ||
                string.IsNullOrWhiteSpace(ward) ||
                string.IsNullOrWhiteSpace(province) ||
                ward.Contains(';') ||
                province.Contains(';'))
                continue;

            var wardKey = NormalizePlaceKey(ward);
            var provinceKey = NormalizePlaceKey(province);

            if (!validPairs.Contains($"{wardKey}|{provinceKey}"))
                continue;

            // Tránh ghi đè nếu ID đã tồn tại.
            index.VerifiedVnptLocations.TryAdd(
                id,
                new VnptReconciliation(ward, province));
        }
    }

    // =========================================================
    // NORMALIZATION
    // =========================================================

    private static string NormalizePlaceKey(string value)
    {
        var result = NormalizeVietnamese(value);

        result = Regex.Replace(
            result,
            @"^(thanh pho|tinh|quan|huyen|thi xa|thi tran|phuong|xa)\s+",
            "",
            RegexOptions.IgnoreCase);

        return result.Trim();
    }

    private static int WordCount(string value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? 0
            : value.Split(
                ' ',
                StringSplitOptions.RemoveEmptyEntries).Length;
    }

    private static string NormalizeVietnamese(string value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        var normalized = value.Normalize(NormalizationForm.FormD);
        var result = new StringBuilder();

        foreach (var c in normalized)
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(c);

            if (category != UnicodeCategory.NonSpacingMark)
                result.Append(c);
        }

        return result
            .ToString()
            .Replace('đ', 'd')
            .Replace('Đ', 'D')
            .Normalize(NormalizationForm.FormC)
            .ToLowerInvariant()
            .Trim();
    }

    // =========================================================
    // TOKEN MATCHING
    // =========================================================

    private static string[] GetWords(string value)
    {
        return Regex.Matches(value, @"[\p{L}\p{N}]+")
            .Cast<Match>()
            .Select(x => x.Value)
            .ToArray();
    }

    private static List<AdministrativeMapping> FindMappings(
        Dictionary<string, List<AdministrativeMapping>> dictionary,
        string normalizedAddress,
        int maxWords)
    {
        var result = new List<AdministrativeMapping>();
        var seen = new HashSet<AdministrativeMapping>();

        var words = GetWords(normalizedAddress);

        for (int start = 0; start < words.Length; start++)
        {
            var builder = new StringBuilder();
            int limit = Math.Min(maxWords, words.Length - start);

            for (int length = 1; length <= limit; length++)
            {
                if (length == 1)
                    builder.Append(words[start]);
                else
                    builder.Append(' ').Append(words[start + length - 1]);

                if (!dictionary.TryGetValue(
                    builder.ToString(),
                    out var mappings))
                    continue;

                foreach (var mapping in mappings)
                {
                    if (seen.Add(mapping))
                        result.Add(mapping);
                }
            }
        }

        return result;
    }

    private static bool ContainsNormalizedName(
        string[] addressWords,
        string normalizedName)
    {
        if (string.IsNullOrWhiteSpace(normalizedName))
            return false;

        var target = GetWords(normalizedName);

        if (target.Length == 0 ||
            target.Length > addressWords.Length)
            return false;

        for (int i = 0; i <= addressWords.Length - target.Length; i++)
        {
            bool matched = true;

            for (int j = 0; j < target.Length; j++)
            {
                if (!addressWords[i + j].Equals(
                    target[j],
                    StringComparison.OrdinalIgnoreCase))
                {
                    matched = false;
                    break;
                }
            }

            if (matched)
                return true;
        }

        return false;
    }

    private static List<string> DistinctNames(IEnumerable<string> names)
    {
        return names
            .Where(x => !string.IsNullOrWhiteSpace(x))
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();
    }

    // =========================================================
    // FIND CURRENT WARDS
    // =========================================================

    private static List<CurrentWard> FindCurrentWards(
        string[] addressWords,
        AdministrativeIndex index)
    {
        var result = new List<CurrentWard>();

        // Dò theo cụm từ xuất hiện trong địa chỉ.
        // Không duyệt toàn bộ 4.000+ xã/phường.
        for (int start = 0; start < addressWords.Length; start++)
        {
            var builder = new StringBuilder();
            int limit = Math.Min(
                index.MaxWords,
                addressWords.Length - start);

            for (int length = 1; length <= limit; length++)
            {
                if (length == 1)
                    builder.Append(addressWords[start]);
                else
                    builder.Append(' ').Append(addressWords[start + length - 1]);

                if (!index.CurrentWards.TryGetValue(
                    builder.ToString(),
                    out var matches))
                    continue;

                result.AddRange(matches);
            }
        }

        return result;
    }

    // =========================================================
    // EXTRACT WARD
    // =========================================================

    private static string? ExtractWard(
     string normalizedAddress,
     string? province,
     AdministrativeIndex index)
    {
        if (string.IsNullOrWhiteSpace(normalizedAddress))
            return null;

        var words = GetWords(normalizedAddress);
        var provinceKey = NormalizePlaceKey(province ?? "");

        // 1. Ưu tiên xã/phường hiện hành.
        var currentMatches = FindCurrentWards(words, index);

        if (!string.IsNullOrWhiteSpace(province))
        {
            var sameProvince = currentMatches
                .Where(x => x.ProvinceKey == provinceKey)
                .ToList();

            if (sameProvince.Count > 0)
                currentMatches = sameProvince;
        }

        var currentNames = DistinctNames(
            currentMatches.Select(x => x.Ward));

        if (currentNames.Count == 1)
            return currentNames[0];

        // 2. Tìm xã cũ và dùng huyện/tỉnh cũ để xác định xã mới.
        var oldMatches = FindMappings(
            index.OldWards,
            normalizedAddress,
            index.MaxWords);

        var qualified = oldMatches
            .Where(x =>
                (!string.IsNullOrWhiteSpace(x.OldDistrictKey) &&
                 ContainsNormalizedName(words, x.OldDistrictKey)) ||
                (!string.IsNullOrWhiteSpace(x.OldProvinceKey) &&
                 ContainsNormalizedName(words, x.OldProvinceKey)))
            .ToList();

        if (!string.IsNullOrWhiteSpace(province))
        {
            var sameProvince = qualified
                .Where(x => x.NewProvinceKey == provinceKey)
                .ToList();

            if (sameProvince.Count > 0)
                qualified = sameProvince;
        }

        var mappedNames = DistinctNames(
            qualified.Select(x => x.NewWard));

        if (mappedNames.Count == 1)
            return mappedNames[0];

        // 3. Nếu tên xã cũ không khớp trực tiếp,
        // thử lấy xã mới xuất hiện trong địa chỉ.
        var newMatches = FindMappings(
            index.NewWards,
            normalizedAddress,
            index.MaxWords);

        if (!string.IsNullOrWhiteSpace(province))
        {
            var sameProvince = newMatches
                .Where(x => x.NewProvinceKey == provinceKey)
                .ToList();

            if (sameProvince.Count > 0)
                newMatches = sameProvince;
        }

        var newNames = DistinctNames(
            newMatches.Select(x => x.NewWard));

        if (newNames.Count == 1)
            return newNames[0];

        return null;
    }
    // =========================================================
    // EXTRACT PROVINCE
    // =========================================================


    private static string ExtractProvince(
     string normalizedAddress,
     string? sourceProvince,
     AdministrativeIndex index)
    {
        var words = GetWords(normalizedAddress);

        // 1. Ưu tiên tỉnh được cung cấp trực tiếp.
        if (!string.IsNullOrWhiteSpace(sourceProvince))
        {
            var source = NormalizePlaceKey(sourceProvince);

            if (index.CurrentProvinceNames.TryGetValue(
                source,
                out var currentProvince))
            {
                return currentProvince;
            }

            if (index.OldProvinces.TryGetValue(
                source,
                out var oldProvinceMappings))
            {
                var mapped = DistinctNames(
                    oldProvinceMappings.Select(x => x.NewProvince));

                if (mapped.Count == 1)
                    return mapped[0];
            }
        }

        if (words.Length == 0)
            return CleanProvince(sourceProvince ?? "");

        // 2. Tìm tỉnh hiện hành xuất hiện trong địa chỉ.
        var provinceMatches = index.CurrentProvinceNames
            .Where(x => ContainsNormalizedName(words, x.Key))
            .Select(x => x.Value);

        var provinces = DistinctNames(provinceMatches);

        if (provinces.Count == 1)
            return provinces[0];

        // 3. Tìm xã/phường hiện hành.
        var currentWards = FindCurrentWards(words, index);

        provinces = DistinctNames(
            currentWards.Select(x => x.Province));

        if (provinces.Count == 1)
            return provinces[0];

        // 4. Tìm xã cũ có huyện hoặc tỉnh cũ đi kèm.
        var oldWardMatches = FindMappings(
            index.OldWards,
            normalizedAddress,
            index.MaxWords);

        var qualifiedOldWards = oldWardMatches
            .Where(x =>
                (!string.IsNullOrWhiteSpace(x.OldDistrictKey) &&
                 ContainsNormalizedName(words, x.OldDistrictKey)) ||
                (!string.IsNullOrWhiteSpace(x.OldProvinceKey) &&
                 ContainsNormalizedName(words, x.OldProvinceKey)))
            .ToList();

        provinces = DistinctNames(
            qualifiedOldWards.Select(x => x.NewProvince));

        if (provinces.Count == 1)
            return provinces[0];

        // 5. Tìm huyện cũ.
        var districtMatches = FindMappings(
            index.OldDistricts,
            normalizedAddress,
            index.MaxWords);

        provinces = DistinctNames(
            districtMatches.Select(x => x.NewProvince));

        if (provinces.Count == 1)
            return provinces[0];

        // 6. Nếu chỉ có tên xã mới và tên đó xuất hiện ở nhiều tỉnh,
        // ưu tiên tỉnh có nhiều dấu hiệu khớp nhất.
        var newWardMatches = FindMappings(
            index.NewWards,
            normalizedAddress,
            index.MaxWords);

        provinces = DistinctNames(
            newWardMatches.Select(x => x.NewProvince));

        if (provinces.Count == 1)
            return provinces[0];

        return CleanProvince(sourceProvince ?? "");
    }
    // =========================================================
    // FILE PATHS
    // =========================================================

    private static string FindAdministrativeFile(string fileName)
    {
        var startPaths = new[]
        {
            Directory.GetCurrentDirectory(),
            AppContext.BaseDirectory
        };

        foreach (var startPath in startPaths)
        {
            var current = new DirectoryInfo(startPath);

            while (current != null)
            {
                var candidate = Path.Combine(
                    current.FullName,
                    "Data",
                    "Administrative",
                    fileName);

                if (File.Exists(candidate))
                    return candidate;

                current = current.Parent;
            }
        }

        throw new FileNotFoundException(
            $"Không tìm thấy Data/Administrative/{fileName}");
    }

    private static string FindDataFile()
    {
        var startPaths = new[]
        {
            Directory.GetCurrentDirectory(),
            AppContext.BaseDirectory
        };

        foreach (var startPath in startPaths)
        {
            var current = new DirectoryInfo(startPath);

            while (current != null)
            {
                var candidate = Path.Combine(
                    current.FullName,
                    "Data",
                    "Locations",
                    "locations.json");

                if (File.Exists(candidate))
                    return candidate;

                current = current.Parent;
            }
        }

        throw new FileNotFoundException(
            "Không tìm thấy Data/Locations/locations.json.");
    }

    // =========================================================
    // HELPERS
    // =========================================================

    private static string GetIdText(JsonElement element)
    {
        return element.ValueKind switch
        {
            JsonValueKind.String =>
                element.GetString() ?? string.Empty,

            JsonValueKind.Number =>
                element.GetRawText(),

            _ => string.Empty
        };
    }

    private static string CleanProvince(string value)
    {
        var result = value.Trim();

        result = Regex.Replace(
            result,
            @"\s*,?\s*Việt Nam\s*$",
            "",
            RegexOptions.IgnoreCase);

        return result.Trim().TrimEnd('.', ',');
    }

    private static (decimal? Latitude, decimal? Longitude)
        ExtractCoordinates(string address)
    {
        if (string.IsNullOrWhiteSpace(address))
            return (null, null);

        var match = Regex.Match(
            address,
            @"^\s*([-+]?\d{1,2}(?:\.\d+)?)\s*[,;]\s*([-+]?\d{2,3}(?:\.\d+)?)\s*$");

        if (!match.Success)
            return (null, null);

        if (!decimal.TryParse(
                match.Groups[1].Value,
                NumberStyles.Float,
                CultureInfo.InvariantCulture,
                out var latitude) ||
            !decimal.TryParse(
                match.Groups[2].Value,
                NumberStyles.Float,
                CultureInfo.InvariantCulture,
                out var longitude))
        {
            return (null, null);
        }

        return IsValidCoordinates(latitude, longitude)
            ? (latitude, longitude)
            : (null, null);
    }

    private static bool IsValidCoordinates(
        decimal? latitude,
        decimal? longitude)
    {
        return latitude.HasValue &&
               longitude.HasValue &&
               latitude.Value >= -90 &&
               latitude.Value <= 90 &&
               longitude.Value >= -180 &&
               longitude.Value <= 180;
    }

    private static decimal? ReadNullableDecimal(JsonElement element)
    {
        if (element.ValueKind == JsonValueKind.Number &&
            element.TryGetDecimal(out var number))
            return number;

        if (element.ValueKind == JsonValueKind.String)
        {
            var value = element.GetString();

            if (decimal.TryParse(
                value,
                NumberStyles.Any,
                CultureInfo.InvariantCulture,
                out var parsed))
                return parsed;
        }

        return null;
    }

    private static string? EmptyToNull(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim();
    }

    private static bool Contains(string? source, string value)
    {
        return !string.IsNullOrEmpty(source) &&
               source.Contains(
                   value,
                   StringComparison.OrdinalIgnoreCase);
    }

    // =========================================================
    // JSON MODEL
    // =========================================================

    private sealed class VnptStore
    {
        [JsonPropertyName("id")]
        public JsonElement Id { get; set; }

        [JsonPropertyName("name")]
        public string? Name { get; set; }

        [JsonPropertyName("address")]
        public string? Address { get; set; }

        [JsonPropertyName("mobile")]
        public string? Mobile { get; set; }

        [JsonPropertyName("province")]
        public string? Province { get; set; }

        [JsonPropertyName("district")]
        public string? District { get; set; }

        [JsonPropertyName("village")]
        public string? Village { get; set; }

        [JsonPropertyName("latitude")]
        public JsonElement Latitude { get; set; }

        [JsonPropertyName("longitude")]
        public JsonElement Longitude { get; set; }

        [JsonPropertyName("openingHours")]
        public string? OpeningHours { get; set; }
    }
}
