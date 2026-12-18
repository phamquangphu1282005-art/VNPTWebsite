
using System.Security.Claims;

namespace VNPT.Api.Middleware;

public sealed class ForcePasswordChangeMiddleware
{
    private readonly RequestDelegate _next;

    public ForcePasswordChangeMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        var isAuthenticated =
            context.User.Identity?.IsAuthenticated == true;

        var isApiRequest = context.Request.Path.StartsWithSegments(
            "/api",
            StringComparison.OrdinalIgnoreCase);

        var mustChangePassword = string.Equals(
            context.User.FindFirst("mustChangePassword")?.Value,
            "true",
            StringComparison.OrdinalIgnoreCase);

        var requestPath = context.Request.Path.Value ?? string.Empty;

        var isAllowedPath =
            string.Equals(
                requestPath,
                "/api/auth/login",
                StringComparison.OrdinalIgnoreCase)
            ||
            string.Equals(
                requestPath,
                "/api/auth/change-password",
                StringComparison.OrdinalIgnoreCase);

        if (isAuthenticated &&
            isApiRequest &&
            mustChangePassword &&
            !isAllowedPath)
        {
            context.Response.StatusCode =
                StatusCodes.Status403Forbidden;

            context.Response.ContentType = "application/json; charset=utf-8";

            await context.Response.WriteAsJsonAsync(new
            {
                success = false,
                message = "Bạn phải đổi mật khẩu trước khi sử dụng hệ thống.",
                mustChangePassword = true
            });

            return;
        }

        await _next(context);
    }
}
