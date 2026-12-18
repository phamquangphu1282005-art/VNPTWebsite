
namespace VNPT.Domain.Entities.Posts;

public class PostImage
{
    public int PostImageId { get; set; }

    public int PostId { get; set; }

    // Đường dẫn ảnh đã tải lên.
    public string ImageUrl { get; set; } = string.Empty;

    // Mô tả ảnh, có thể để trống.
    public string? AltText { get; set; }

    // Thứ tự hiển thị trong bài viết.
    public int SortOrder { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public Post Post { get; set; } = null!;
}
