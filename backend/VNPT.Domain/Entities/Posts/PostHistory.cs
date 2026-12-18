
namespace VNPT.Domain.Entities.Posts;

public class PostHistory
{
    public int PostHistoryId { get; set; }

    public int PostId { get; set; }

    public int StaffAccountId { get; set; }

    // Created, Updated, Submitted, Approved,
    // Rejected, RequestedChanges, Published, Unpublished, Deleted
    public string Action { get; set; } = string.Empty;

    public string? Description { get; set; }

    public string? OldStatus { get; set; }

    public string? NewStatus { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Post Post { get; set; } = null!;
}
