using ErpSaaSApplication.Notifications;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/notifications")]
[Authorize]
public class NotificationController : ControllerBase
{
    private readonly NotificationService _svc;

    public NotificationController(NotificationService svc) => _svc = svc;

    private Guid TenantId => Guid.Parse(User.FindFirstValue("tenant_id")!);
    private Guid UserId => Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpGet]
    public async Task<IActionResult> List([FromQuery] int limit = 50, [FromQuery] bool unreadOnly = false, CancellationToken ct = default)
    {
        var items = await _svc.GetUserNotificationsAsync(TenantId, UserId, limit, unreadOnly, ct);
        return Ok(items);
    }

    [HttpGet("unread-count")]
    public async Task<IActionResult> UnreadCount(CancellationToken ct = default)
    {
        var count = await _svc.GetUnreadCountAsync(TenantId, UserId, ct);
        return Ok(new { count });
    }

    [HttpPost("{id}/read")]
    public async Task<IActionResult> MarkRead(Guid id, CancellationToken ct = default)
    {
        await _svc.MarkReadAsync(TenantId, id, ct);
        return Ok();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead(CancellationToken ct = default)
    {
        await _svc.MarkAllReadAsync(TenantId, UserId, ct);
        return Ok();
    }
}
