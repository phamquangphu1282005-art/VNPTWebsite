namespace VNPT.Domain.Entities.Chats;

public class ChatLead
{
    public int ChatLeadId { get; set; }
    public Guid ConversationId { get; set; }

    public string? FullName { get; set; }
    public string? PhoneNumber { get; set; }

    public int? ServiceId { get; set; }
    public string? ServiceNameSnapshot { get; set; }

    public int? SelectedPackageId { get; set; }
    public string? SelectedPackageNameSnapshot { get; set; }
    public decimal? SelectedPackagePriceSnapshot { get; set; }

    public string? UsagePurpose { get; set; }
    public string? BudgetRange { get; set; }
    public string? InstallationAddress { get; set; }
    public string? PreferredInstallationTime { get; set; }
    public string? Preferences { get; set; }
    public string? CustomerNote { get; set; }

    public string? ContactMethod { get; set; }
    public string LeadStatus { get; set; } = "New";
    public string? ChatbotSummary { get; set; }
    public string Source { get; set; } = "Chatbot";

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public ChatConversation Conversation { get; set; } = null!;
}
