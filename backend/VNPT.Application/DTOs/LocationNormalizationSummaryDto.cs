namespace VNPT.Application.DTOs;

public class LocationNormalizationSummaryDto
{
    public int TotalPending { get; set; }

    public int HighCount { get; set; }

    public int MediumCount { get; set; }

    public int LowCount { get; set; }

    public int NoneCount { get; set; }

    public int UnidentifiedCount { get; set; }

    public int MultiProvinceCount { get; set; }

    public List<ProvinceNormalizationCountDto> ProvinceCounts { get; set; }
        = new();
}

public class ProvinceNormalizationCountDto
{
    public string Province { get; set; } = string.Empty;

    public int Count { get; set; }
}