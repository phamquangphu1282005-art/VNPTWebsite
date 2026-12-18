
namespace VNPT.Domain.Entities.Posts;

public class Post
{

    public int PostId { get; set; }

    // News hoặc Promotion
    public string Category { get; set; } = "News";

    public string Title { get; set; } = string.Empty;

    public string Slug { get; set; } = string.Empty;

    public string? ShortDescription { get; set; }

    public string Content { get; set; } = string.Empty;

    public string? ThumbnailUrl { get; set; }

    public bool IsFeatured { get; set; }

    // Trạng thái xuất bản
    public bool IsPublished { get; set; }

    // Xóa mềm
    public bool IsDeleted { get; set; }

    public DateTime? PublishedAt { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    // Người tạo
    public int AuthorStaffAccountId { get; set; }

    // Quy trình duyệt
    public string ApprovalStatus { get; set; } = "Draft";

    public DateTime? SubmittedAt { get; set; }

    public int? LastEditedByStaffAccountId { get; set; }

    public int? ReviewedByStaffAccountId { get; set; }

    public DateTime? ReviewedAt { get; set; }

    public string? ReviewNote { get; set; }

    public int? PublishedByStaffAccountId { get; set; }

    // Lịch sử bài viết
       public ICollection<PostHistory> Histories { get; set; }
        = new List<PostHistory>();

    // Danh sách ảnh nội dung của bài viết.
    public ICollection<PostImage> Images { get; set; }
        = new List<PostImage>();
}
