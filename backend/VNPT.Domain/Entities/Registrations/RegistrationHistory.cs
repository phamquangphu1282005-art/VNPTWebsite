
using VNPT.Domain.Enums;

namespace VNPT.Domain.Entities.Registrations;

public class RegistrationHistory
{
    public int RegistrationHistoryId { get; set; }

    public int RegistrationRequestId { get; set; }

    public RegistrationStatus? PreviousStatus { get; set; }

    public RegistrationStatus NewStatus { get; set; }

    public string? Note { get; set; }

    public string? ChangedByName { get; set; }

    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

    public RegistrationRequest RegistrationRequest { get; set; } = null!;
}
