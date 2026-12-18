
namespace VNPT.Domain.Enums;

public enum InstallationStatus
{
    NotScheduled = 1,
    Scheduled = 2,
    Assigned = 3,
    TechnicianOnTheWay = 4,
    Arrived = 5,
    Installing = 6,
    Completed = 7,
    Failed = 8,
    Cancelled = 9
}
