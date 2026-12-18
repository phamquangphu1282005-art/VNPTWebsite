namespace VNPT.Domain.Entities.Chats;

public class ChatMessage
{
    public long ChatMessageId { get; set; }

    public Guid ConversationId { get; set; }

    // Visitor, Staff, System
    public string SenderType { get; set; } = string.Empty;

    public int? StaffAccountId { get; set; }

    public string Content { get; set; } = string.Empty;

    public DateTime SentAt { get; set; } = DateTime.UtcNow;

    public bool IsRead { get; set; }

    public DateTime? ReadAt { get; set; }

    public ChatConversation Conversation { get; set; } = null!;
}
