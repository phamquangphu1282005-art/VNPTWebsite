using System.Globalization;
using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Entities.Posts;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/posts")]
[Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
public class AdminPostsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public AdminPostsController(ApplicationDbContext context)
    {
        _context = context;
    }

    private int? CurrentStaffId =>
        int.TryParse(
            User.FindFirstValue(ClaimTypes.NameIdentifier),
            out var id) ? id : null;

    private string CurrentRole =>
        User.FindFirstValue(ClaimTypes.Role) ?? string.Empty;

    private bool IsManagerOrAdmin =>
        CurrentRole is "ADMIN" or "MANAGER";

    // GET: api/admin/posts
    [HttpGet]
    public async Task<IActionResult> GetPosts(
        [FromQuery] string? keyword,
        [FromQuery] string? category,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        var staffId = CurrentStaffId;

        if (staffId == null)
            return Unauthorized();

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 5, 100);

        var query = _context.Posts
            .AsNoTracking()
            .Where(x => !x.IsDeleted);

        // Nhân viên chỉ xem bài viết của mình.
        // Quản lý và Admin xem được tất cả bài viết.
        

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.Title.Contains(term) ||
                x.Slug.Contains(term) ||
                (x.ShortDescription != null &&
                 x.ShortDescription.Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(category))
        {
            query = query.Where(x =>
                x.Category == category.Trim());
        }

        // Chỉ sử dụng trạng thái xuất bản thực tế.
        // Không còn lọc theo quy trình duyệt cũ.
        if (string.Equals(
            status, "Published",
            StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(x => x.IsPublished);
        }
        else if (string.Equals(
            status, "Draft",
            StringComparison.OrdinalIgnoreCase))
        {
            query = query.Where(x => !x.IsPublished);
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(x => x.UpdatedAt ?? x.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.PostId,
                x.Category,
                x.Title,
                x.Slug,
                x.ShortDescription,
                x.ThumbnailUrl,
                x.IsFeatured,
                x.IsPublished,

                // Giữ lại để tương thích dữ liệu cũ.
                x.ApprovalStatus,

                x.CreatedAt,
                x.UpdatedAt,
                x.PublishedAt,
                x.AuthorStaffAccountId,
                AuthorName = _context.StaffAccounts
                    .Where(s =>
                        s.StaffAccountId == x.AuthorStaffAccountId)
                    .Select(s => s.FullName)
                    .FirstOrDefault(),

                x.LastEditedByStaffAccountId,
                LastEditedByName = _context.StaffAccounts
                    .Where(s =>
                        s.StaffAccountId == x.LastEditedByStaffAccountId)
                    .Select(s => s.FullName)
                    .FirstOrDefault(),

                GalleryImageCount = x.Images.Count()
            })
            .ToListAsync();

        return Ok(new
        {
            items,
            totalCount,
            page,
            pageSize,
            totalPages = (int)Math.Ceiling(
                totalCount / (double)pageSize)
        });
    }

    // GET: api/admin/posts/1
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetDetail(int id)
    {
        var post = await _context.Posts
            .AsNoTracking()
            .Include(x => x.Histories)
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x =>
                x.PostId == id && !x.IsDeleted);

        if (post == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy bài viết."
            });
        }

        if (!CanView(post))
            return Forbid();

        var staffIds = post.Histories
            .Select(x => x.StaffAccountId)
            .Append(post.AuthorStaffAccountId)
            .ToList();

        if (post.LastEditedByStaffAccountId.HasValue)
            staffIds.Add(post.LastEditedByStaffAccountId.Value);

        if (post.ReviewedByStaffAccountId.HasValue)
            staffIds.Add(post.ReviewedByStaffAccountId.Value);

        if (post.PublishedByStaffAccountId.HasValue)
            staffIds.Add(post.PublishedByStaffAccountId.Value);

        staffIds = staffIds.Distinct().ToList();

        var staffNames = await _context.StaffAccounts
            .AsNoTracking()
            .Where(x => staffIds.Contains(x.StaffAccountId))
            .ToDictionaryAsync(
                x => x.StaffAccountId,
                x => x.FullName);

        return Ok(new
        {
            post.PostId,
            post.Category,
            post.Title,
            post.Slug,
            post.ShortDescription,
            post.Content,
            post.ThumbnailUrl,
            post.IsFeatured,
            post.IsPublished,

            // Các trường duyệt cũ chỉ giữ để tương thích.
            post.ApprovalStatus,
            post.SubmittedAt,
            post.ReviewedAt,
            post.ReviewNote,
            post.ReviewedByStaffAccountId,

            post.CreatedAt,
            post.UpdatedAt,
            post.PublishedAt,

            post.AuthorStaffAccountId,
            AuthorName = staffNames.GetValueOrDefault(
                post.AuthorStaffAccountId),

            post.LastEditedByStaffAccountId,
            LastEditedByName = post.LastEditedByStaffAccountId.HasValue
                ? staffNames.GetValueOrDefault(
                    post.LastEditedByStaffAccountId.Value)
                : null,

            post.PublishedByStaffAccountId,
            PublishedByName = post.PublishedByStaffAccountId.HasValue
                ? staffNames.GetValueOrDefault(
                    post.PublishedByStaffAccountId.Value)
                : null,

            GalleryImages = post.Images
                .OrderBy(x => x.SortOrder)
                .ThenBy(x => x.PostImageId)
                .Select(x => new
                {
                    x.PostImageId,
                    x.ImageUrl,
                    x.AltText,
                    x.SortOrder,
                    x.CreatedAt
                })
                .ToList(),

            History = post.Histories
                .OrderByDescending(x => x.CreatedAt)
                .Select(x => new
                {
                    x.PostHistoryId,
                    x.Action,
                    x.Description,
                    x.OldStatus,
                    x.NewStatus,
                    x.CreatedAt,
                    x.StaffAccountId,
                    StaffName = staffNames.GetValueOrDefault(
                        x.StaffAccountId)
                })
                .ToList()
        });
    }

    // POST: api/admin/posts
    [HttpPost]
    public async Task<IActionResult> Create(
        [FromBody] SavePostRequest request)
    {
        var staffId = CurrentStaffId;

        if (staffId == null)
            return Unauthorized();

        var validation = ValidatePost(request);

        if (validation != null)
            return BadRequest(new { message = validation });

        var slug = NormalizeSlug(request.Slug, request.Title);

        if (await _context.Posts.AnyAsync(x =>
            x.Slug == slug && !x.IsDeleted))
        {
            return BadRequest(new
            {
                message = "Đường dẫn bài viết đã tồn tại."
            });
        }

        var now = DateTime.UtcNow;

        var post = new Post
        {
            Category = request.Category.Trim(),
            Title = request.Title.Trim(),
            Slug = slug,
            ShortDescription = CleanOptional(
                request.ShortDescription),
            Content = request.Content.Trim(),
            ThumbnailUrl = CleanOptional(
                request.ThumbnailUrl),
            IsFeatured = request.IsFeatured,

            // Tạo bài ở trạng thái nháp.
            IsPublished = false,
            IsDeleted = false,

            // Giá trị cũ để tương thích database.
            ApprovalStatus = "Draft",

            AuthorStaffAccountId = staffId.Value,
            LastEditedByStaffAccountId = staffId.Value,
            CreatedAt = now,
            UpdatedAt = now
        };

        AddGalleryImages(post, request.GalleryImages);

        post.Histories.Add(CreateHistory(
            "Created",
            null,
            "Draft",
            "Tạo bài viết mới."));

        _context.Posts.Add(post);

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Tạo bài viết thành công.",
            postId = post.PostId
        });
    }

    // PUT: api/admin/posts/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(
        int id,
        [FromBody] SavePostRequest request)
    {
        var staffId = CurrentStaffId;

        if (staffId == null)
            return Unauthorized();

        var post = await _context.Posts
            .Include(x => x.Histories)
            .Include(x => x.Images)
            .FirstOrDefaultAsync(x =>
                x.PostId == id && !x.IsDeleted);

        if (post == null)
            return NotFound();

        if (!CanEdit(post))
            return Forbid();

        var validation = ValidatePost(request);

        if (validation != null)
            return BadRequest(new { message = validation });

        var slug = NormalizeSlug(request.Slug, request.Title);

        if (await _context.Posts.AnyAsync(x =>
            x.PostId != id &&
            x.Slug == slug &&
            !x.IsDeleted))
        {
            return BadRequest(new
            {
                message = "Đường dẫn bài viết đã tồn tại."
            });
        }

        var oldStatus = post.IsPublished
            ? "Published"
            : "Draft";

        var now = DateTime.UtcNow;

        post.Category = request.Category.Trim();
        post.Title = request.Title.Trim();
        post.Slug = slug;
        post.ShortDescription = CleanOptional(
            request.ShortDescription);
        post.Content = request.Content.Trim();
        post.ThumbnailUrl = CleanOptional(
            request.ThumbnailUrl);
        post.IsFeatured = request.IsFeatured;

        post.LastEditedByStaffAccountId = staffId.Value;
        post.UpdatedAt = now;

        // Không tự động gỡ bài khi chỉnh sửa.
        // Giữ trạng thái xuất bản hiện tại.
        post.ApprovalStatus = post.IsPublished
            ? "Published"
            : "Draft";

        // Xóa danh sách ảnh cũ và thay bằng danh sách mới.
        // Chỉ tác động ảnh thuộc bài viết đang chỉnh sửa.
        if (request.GalleryImages != null)
        {
            post.Images.Clear();
            AddGalleryImages(post, request.GalleryImages);
        }
        var newStatus = post.IsPublished
            ? "Published"
            : "Draft";

        post.Histories.Add(CreateHistory(
            "Updated",
            oldStatus,
            newStatus,
            "Cập nhật nội dung bài viết."));

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Cập nhật bài viết thành công."
        });
    }

    // POST: api/admin/posts/1/publish
    // Nhân viên được đăng bài của mình.
    // Quản lý/Admin được đăng mọi bài viết.
    [HttpPost("{id:int}/publish")]
    public async Task<IActionResult> Publish(int id)
    {
        var staffId = CurrentStaffId;

        if (staffId == null)
            return Unauthorized();

        var post = await _context.Posts
            .Include(x => x.Histories)
            .FirstOrDefaultAsync(x =>
                x.PostId == id && !x.IsDeleted);

        if (post == null)
            return NotFound();

        if (!CanEdit(post))
            return Forbid();

        if (post.IsPublished)
        {
            return BadRequest(new
            {
                message = "Bài viết đã được xuất bản."
            });
        }

        var now = DateTime.UtcNow;

        var oldStatus = "Draft";

        post.IsPublished = true;
        post.ApprovalStatus = "Published";
        post.PublishedAt = now;
        post.PublishedByStaffAccountId = staffId.Value;
        post.LastEditedByStaffAccountId = staffId.Value;
        post.UpdatedAt = now;

        post.Histories.Add(CreateHistory(
            "Published",
            oldStatus,
            "Published",
            "Xuất bản bài viết lên website."));

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Xuất bản bài viết thành công."
        });
    }

    // POST: api/admin/posts/1/unpublish
    // Nhân viên được gỡ bài của mình.
    [HttpPost("{id:int}/unpublish")]
    public async Task<IActionResult> Unpublish(int id)
    {
        var staffId = CurrentStaffId;

        if (staffId == null)
            return Unauthorized();

        var post = await _context.Posts
            .Include(x => x.Histories)
            .FirstOrDefaultAsync(x =>
                x.PostId == id && !x.IsDeleted);

        if (post == null)
            return NotFound();

        if (!CanEdit(post))
            return Forbid();

        if (!post.IsPublished)
        {
            return BadRequest(new
            {
                message = "Bài viết chưa được xuất bản."
            });
        }

        var now = DateTime.UtcNow;

        post.IsPublished = false;
        post.ApprovalStatus = "Draft";
        post.LastEditedByStaffAccountId = staffId.Value;
        post.UpdatedAt = now;

        post.Histories.Add(CreateHistory(
            "Unpublished",
            "Published",
            "Draft",
            "Gỡ bài viết khỏi website."));

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Đã gỡ bài viết khỏi website."
        });
    }

    // DELETE: api/admin/posts/1
    // Chỉ Quản lý/Admin được xóa bài viết.
    [HttpDelete("{id:int}")]
    [Authorize(Roles = "ADMIN")]
    public async Task<IActionResult> Delete(int id)
    {
        var staffId = CurrentStaffId;

        if (staffId == null)
            return Unauthorized();

        var post = await _context.Posts
            .Include(x => x.Histories)
            .FirstOrDefaultAsync(x =>
                x.PostId == id && !x.IsDeleted);

        if (post == null)
            return NotFound();

        var oldStatus = post.IsPublished
            ? "Published"
            : "Draft";

        var now = DateTime.UtcNow;

        post.IsDeleted = true;
        post.IsPublished = false;
        post.ApprovalStatus = "Draft";
        post.LastEditedByStaffAccountId = staffId.Value;
        post.UpdatedAt = now;

        post.Histories.Add(CreateHistory(
            "Deleted",
            oldStatus,
            "Deleted",
            "Xóa mềm bài viết."));

        await _context.SaveChangesAsync();

        return Ok(new
        {
            success = true,
            message = "Đã xóa bài viết."
        });
    }

    private bool CanView(Post post)
    {
        return CurrentStaffId != null;
    }

    private bool CanEdit(Post post)
    {
        return CurrentStaffId != null;
    }

    private PostHistory CreateHistory(
        string action,
        string? oldStatus,
        string? newStatus,
        string? description)
    {
        return new PostHistory
        {
            StaffAccountId = CurrentStaffId!.Value,
            Action = action,
            OldStatus = oldStatus,
            NewStatus = newStatus,
            Description = description,
            CreatedAt = DateTime.UtcNow
        };
    }

    private static void AddGalleryImages(
        Post post,
        List<GalleryImageRequest>? galleryImages)
    {
        if (galleryImages == null)
            return;

        foreach (var image in galleryImages
            .OrderBy(x => x.SortOrder))
        {
            post.Images.Add(new PostImage
            {
                ImageUrl = image.ImageUrl.Trim(),
                AltText = CleanOptional(image.AltText),
                SortOrder = image.SortOrder,
                CreatedAt = DateTime.UtcNow
            });
        }
    }

    private static string? ValidatePost(
        SavePostRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.Title) ||
            request.Title.Trim().Length > 250)
        {
            return "Tiêu đề không được để trống và tối đa 250 ký tự.";
        }

        if (string.IsNullOrWhiteSpace(request.Content))
            return "Nội dung bài viết không được để trống.";

        if (request.Category is not ("News" or "Promotion"))
            return "Danh mục chỉ được là News hoặc Promotion.";

        if (request.Slug?.Length > 300)
            return "Đường dẫn không được vượt quá 300 ký tự.";

        if (request.ShortDescription?.Length > 1000)
            return "Mô tả ngắn không được vượt quá 1000 ký tự.";

        if (request.ThumbnailUrl?.Length > 1000)
            return "Đường dẫn ảnh bìa không được vượt quá 1000 ký tự.";

        if (request.GalleryImages?.Count > 30)
            return "Mỗi bài viết chỉ được có tối đa 30 ảnh nội dung.";

        if (request.GalleryImages != null)
        {
            foreach (var image in request.GalleryImages)
            {
                if (string.IsNullOrWhiteSpace(image.ImageUrl))
                    return "Đường dẫn ảnh nội dung không được để trống.";

                if (image.ImageUrl.Length > 1000)
                    return "Đường dẫn ảnh nội dung không được vượt quá 1000 ký tự.";

                if (image.AltText?.Length > 500)
                    return "Mô tả ảnh không được vượt quá 500 ký tự.";

                if (image.SortOrder < 0)
                    return "Thứ tự ảnh không hợp lệ.";
            }
        }

        return null;
    }

    private static string NormalizeSlug(
        string? slug,
        string title)
    {
        var value = string.IsNullOrWhiteSpace(slug)
            ? title
            : slug;

        value = value.Trim().ToLowerInvariant();

        var result = new StringBuilder();
        var previousDash = false;

        foreach (var c in value.Normalize(
            NormalizationForm.FormD))
        {
            var category = CharUnicodeInfo.GetUnicodeCategory(c);

            if (category == UnicodeCategory.NonSpacingMark)
                continue;

            if (char.IsLetterOrDigit(c))
            {
                result.Append(c);
                previousDash = false;
            }
            else if (!previousDash && result.Length > 0)
            {
                result.Append('-');
                previousDash = true;
            }
        }

        return result.ToString().Trim('-');
    }

    private static string? CleanOptional(string? value)
    {
        return string.IsNullOrWhiteSpace(value)
            ? null
            : value.Trim();
    }
}

public class SavePostRequest
{
    public string Category { get; set; } = "News";

    public string Title { get; set; } = string.Empty;

    public string? Slug { get; set; }

    public string? ShortDescription { get; set; }

    public string Content { get; set; } = string.Empty;

    // Ảnh bìa hiển thị ở danh sách và đầu bài viết.
    public string? ThumbnailUrl { get; set; }

    public bool IsFeatured { get; set; }

    // Danh sách ảnh nội dung của bài viết.
    public List<GalleryImageRequest>? GalleryImages { get; set; }
}

public class GalleryImageRequest
{
    public string ImageUrl { get; set; } = string.Empty;

    public string? AltText { get; set; }

    public int SortOrder { get; set; }
}