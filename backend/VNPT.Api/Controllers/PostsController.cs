
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VNPT.Infrastructure.Data;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/posts")]
[AllowAnonymous]
public class PostsController : ControllerBase
{
    private readonly ApplicationDbContext _context;

    public PostsController(ApplicationDbContext context)
    {
        _context = context;
    }

    // GET: api/posts
    // GET: api/posts?category=News
    // GET: api/posts?category=Promotion
    // GET: api/posts?keyword=internet
    [HttpGet]
    public async Task<IActionResult> GetPosts(
        [FromQuery] string? category,
        [FromQuery] string? keyword,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);

        // Không còn phụ thuộc trạng thái duyệt cũ.
        var query = _context.Posts
            .AsNoTracking()
            .Where(x =>
                !x.IsDeleted &&
                x.IsPublished);

        if (!string.IsNullOrWhiteSpace(category))
        {
            var normalizedCategory = category.Trim();

            if (normalizedCategory is not ("News" or "Promotion"))
            {
                return BadRequest(new
                {
                    message = "Danh mục không hợp lệ."
                });
            }

            query = query.Where(x =>
                x.Category == normalizedCategory);
        }

        if (!string.IsNullOrWhiteSpace(keyword))
        {
            var term = keyword.Trim();

            query = query.Where(x =>
                x.Title.Contains(term) ||
                (x.ShortDescription != null &&
                 x.ShortDescription.Contains(term)) ||
                x.Content.Contains(term));
        }

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(x => x.IsFeatured)
            .ThenByDescending(x => x.PublishedAt)
            .ThenByDescending(x => x.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.PostId,
                x.Category,
                x.Title,
                x.Slug,
                x.ShortDescription,
                x.Content,
                x.ThumbnailUrl,
                x.IsFeatured,
                x.PublishedAt,

                GalleryImages = x.Images
                    .OrderBy(i => i.SortOrder)
                    .ThenBy(i => i.PostImageId)
                    .Select(i => new
                    {
                        i.PostImageId,
                        i.ImageUrl,
                        i.AltText,
                        i.SortOrder
                    })
                    .ToList()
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

    // GET: api/posts/5
    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetPost(int id)
    {
        var post = await _context.Posts
            .AsNoTracking()
            .Where(x =>
                x.PostId == id &&
                !x.IsDeleted &&
                x.IsPublished)
            .Select(x => new
            {
                x.PostId,
                x.Category,
                x.Title,
                x.Slug,
                x.ShortDescription,
                x.Content,
                x.ThumbnailUrl,
                x.IsFeatured,
                x.PublishedAt,

                GalleryImages = x.Images
                    .OrderBy(i => i.SortOrder)
                    .ThenBy(i => i.PostImageId)
                    .Select(i => new
                    {
                        i.PostImageId,
                        i.ImageUrl,
                        i.AltText,
                        i.SortOrder
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (post == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy bài viết hoặc bài viết chưa được xuất bản."
            });
        }

        return Ok(post);
    }

    // GET: api/posts/featured
    [HttpGet("featured")]
    public async Task<IActionResult> GetFeaturedPosts(
        [FromQuery] int limit = 5)
    {
        limit = Math.Clamp(limit, 1, 20);

        var items = await _context.Posts
            .AsNoTracking()
            .Where(x =>
                !x.IsDeleted &&
                x.IsPublished &&
                x.IsFeatured)
            .OrderByDescending(x => x.PublishedAt)
            .ThenByDescending(x => x.CreatedAt)
            .Take(limit)
            .Select(x => new
            {
                x.PostId,
                x.Category,
                x.Title,
                x.Slug,
                x.ShortDescription,
                x.ThumbnailUrl,
                x.PublishedAt,

                GalleryImages = x.Images
                    .OrderBy(i => i.SortOrder)
                    .ThenBy(i => i.PostImageId)
                    .Select(i => new
                    {
                        i.PostImageId,
                        i.ImageUrl,
                        i.AltText,
                        i.SortOrder
                    })
                    .ToList()
            })
            .ToListAsync();

        return Ok(items);
    }

    // GET: api/posts/slug/ten-bai-viet
    [HttpGet("slug/{slug}")]
    public async Task<IActionResult> GetPostBySlug(string slug)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return BadRequest(new
            {
                message = "Đường dẫn bài viết không hợp lệ."
            });
        }

        var post = await _context.Posts
            .AsNoTracking()
            .Where(x =>
                x.Slug == slug &&
                !x.IsDeleted &&
                x.IsPublished)
            .Select(x => new
            {
                x.PostId,
                x.Category,
                x.Title,
                x.Slug,
                x.ShortDescription,
                x.Content,
                x.ThumbnailUrl,
                x.IsFeatured,
                x.PublishedAt,

                GalleryImages = x.Images
                    .OrderBy(i => i.SortOrder)
                    .ThenBy(i => i.PostImageId)
                    .Select(i => new
                    {
                        i.PostImageId,
                        i.ImageUrl,
                        i.AltText,
                        i.SortOrder
                    })
                    .ToList()
            })
            .FirstOrDefaultAsync();

        if (post == null)
        {
            return NotFound(new
            {
                message = "Không tìm thấy bài viết."
            });
        }

        return Ok(post);
    }
}
