using System.Net;
using System.Text.Json;

namespace ErpSaaSApi.Middleware;

/// <summary>
/// Catches unhandled exceptions and returns a generic, non-leaking error
/// envelope. Internal details (stack traces, parameter names) are never exposed
/// to the client — only a correlation id is logged server-side.
/// Also injects CORS headers so the Next.js frontend (on a different origin)
/// can call this API directly from the browser.
/// </summary>
public class GlobalExceptionMiddleware
{
    private readonly RequestDelegate _next;
    private readonly ILogger<GlobalExceptionMiddleware> _logger;

    public GlobalExceptionMiddleware(RequestDelegate next, ILogger<GlobalExceptionMiddleware> logger)
    {
        _next = next;
        _logger = logger;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        context.Response.Headers["X-MW-Probe"] = "ran";

        // Inject CORS headers for browser cross-origin calls.
        var origin = context.Request.Headers["Origin"].ToString();
        if (!string.IsNullOrEmpty(origin))
        {
            context.Response.Headers["Access-Control-Allow-Origin"] = origin;
            context.Response.Headers["Access-Control-Allow-Credentials"] = "true";
            context.Response.Headers["Access-Control-Allow-Methods"] = "GET,POST,PUT,DELETE,OPTIONS";
            context.Response.Headers["Access-Control-Allow-Headers"] = "Content-Type,Authorization";
        }
        else
        {
            context.Response.Headers["Access-Control-Allow-Origin"] = "*";
        }

        // Answer CORS preflight requests immediately.
        if (context.Request.Method == "OPTIONS")
        {
            context.Response.StatusCode = 204;
            return;
        }

        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            var correlation = Guid.NewGuid().ToString("N");
            _logger.LogError(ex, "Unhandled exception {CorrelationId}", correlation);
            await WriteProblemAsync(context, correlation);
        }
    }

    private static async Task WriteProblemAsync(HttpContext context, string correlation)
    {
        if (context.Response.HasStarted) return;
        context.Response.Clear();
        context.Response.StatusCode = (int)HttpStatusCode.InternalServerError;
        context.Response.ContentType = "application/json";
        var body = JsonSerializer.Serialize(new
        {
            error = "An unexpected error occurred. Contact support with this reference if it persists.",
            reference = correlation
        });
        await context.Response.WriteAsync(body);
    }
}
