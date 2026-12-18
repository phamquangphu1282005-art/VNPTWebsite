namespace VNPT.Domain.Entities.Subscriptions;

public class SubscriptionContactHistory
{
    public int SubscriptionContactHistoryId { get; set; }

    public int SubscriptionId { get; set; }

    public string ContactedByName { get; set; } = string.Empty;

    public DateTime ContactedAt { get; set; } = DateTime.UtcNow;

    // Ví dụ: NoAnswer, Interested, Renewed, NotInterested.
    public string Result { get; set; } = string.Empty;

    public string? Note { get; set; }

    public DateTime? FollowUpAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Subscription Subscription { get; set; } = null!;
}
