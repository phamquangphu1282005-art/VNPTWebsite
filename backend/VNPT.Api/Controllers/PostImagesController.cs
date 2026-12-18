
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace VNPT.Api.Controllers;

[ApiController]
[Route("api/admin/post-images")]
[Authorize(Roles = "ADMIN,MANAGER,EMPLOYEE")]
public class PostImagesController : ControllerBase
{
    private readonly IWebHostEnvironment _environment;

    private const long MaxFileSize = 5 * 1024 * 1024;

    public PostImagesController(IWebHostEnvironment environment)
    {
        _environment = environment;
    }

    [HttpPost("upload")]
    [RequestSizeLimit(6 * 1024 * 1024)]
    [RequestFormLimits(MultipartBodyLengthLimit = 6 * 1024 * 1024)]
    public async Task<IActionResult> Upload(
        [FromForm] IFormFile? file,
        CancellationToken cancellationToken)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "Vui lòng chọn ảnh." });

        if (file.Length > MaxFileSize)
            return BadRequest(new
            {
                message = "Ảnh không được vượt quá 5 MB."
            });

        var extension = Path.GetExtension(file.FileName)
            .ToLowerInvariant();

        if (extension is not ".jpg" and not ".jpeg"
            and not ".png" and not ".webp")
        {
            return BadRequest(new
            {
                message = "Chỉ chấp nhận ảnh JPG, JPEG, PNG hoặc WEBP."
            });
        }

        // Kiểm tra chữ ký file thực tế, không chỉ dựa vào phần mở rộng.
        var header = new byte[12];

        await using (var input = file.OpenReadStream())
        {
            var bytesRead = await input.ReadAsync(
                header.AsMemory(0, header.Length),
                cancellationToken);

            if (!IsValidImage(header, bytesRead, extension))
            {
                return BadRequest(new
                {
                    message = "Nội dung file không phải ảnh hợp lệ."
                });
            }
        }

        var webRoot = _environment.WebRootPath;

        if (string.IsNullOrWhiteSpace(webRoot))
        {
            webRoot = Path.Combine(
                _environment.ContentRootPath,
                "wwwroot");
        }

        var uploadDirectory = Path.Combine(
            webRoot,
            "uploads",
            "posts");

        Directory.CreateDirectory(uploadDirectory);

        var savedExtension = extension == ".jpeg"
            ? ".jpg"
            : extension;

        var fileName = $"{Guid.NewGuid():N}{savedExtension}";
        var filePath = Path.Combine(uploadDirectory, fileName);

        await using (var output = new FileStream(
            filePath,
            FileMode.CreateNew,
            FileAccess.Write,
            FileShare.None))
        {
            await file.CopyToAsync(output, cancellationToken);
        }

        var imageUrl = $"{Request.Scheme}://{Request.Host}/uploads/posts/{fileName}";

        return Ok(new
        {
            url = imageUrl,
            fileName,
            message = "Tải ảnh lên thành công."
        });
    }

    private static bool IsValidImage(
        byte[] header,
        int length,
        string extension)
    {
        if (extension is ".jpg" or ".jpeg")
        {
            return length >= 3
                && header[0] == 0xFF
                && header[1] == 0xD8
                && header[2] == 0xFF;
        }

        if (extension == ".png")
        {
            return length >= 8
                && header[0] == 0x89
                && header[1] == 0x50
                && header[2] == 0x4E
                && header[3] == 0x47
                && header[4] == 0x0D
                && header[5] == 0x0A
                && header[6] == 0x1A
                && header[7] == 0x0A;
        }

        if (extension == ".webp")
        {
            return length >= 12
                && header[0] == (byte)'R'
                && header[1] == (byte)'I'
                && header[2] == (byte)'F'
                && header[3] == (byte)'F'
                && header[8] == (byte)'W'
                && header[9] == (byte)'E'
                && header[10] == (byte)'B'
                && header[11] == (byte)'P';
        }

        return false;
    }
}
