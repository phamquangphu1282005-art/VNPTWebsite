
namespace VNPT.Domain.Entities.Chats;

public class ChatConversation
{
    public Guid ConversationId { get; set; } = Guid.NewGuid();

    // SHA-256 hash của visitor token, không lưu token gốc.
    public string VisitorTokenHash { get; set; } = string.Empty;

    // Bot, Waiting, Active, Closed
    public string Status { get; set; } = "Bot";

    // New, AwaitingPhone, UnderstandingNeed,
    // Recommended, Adjusting, Accepted, Handoff
    public string ConsultationStage { get; set; } = "New";

    // Thời điểm khách cung cấp số điện thoại hợp lệ.
    public DateTime? PhoneProvidedAt { get; set; }

    // Số lần AI đã thực sự gửi đề xuất gói cước.
    public int RecommendationCount { get; set; } = 0;

    // Thời điểm gửi đề xuất gần nhất.
    public DateTime? LastRecommendedAt { get; set; }

    public int? AssignedStaffAccountId { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime LastMessageAt { get; set; } = DateTime.UtcNow;

    public DateTime? ClosedAt { get; set; }

    public ICollection<ChatMessage> Messages { get; set; }
        = new List<ChatMessage>();
}
