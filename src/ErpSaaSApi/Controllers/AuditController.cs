using ErpSaaSApplication.Audit;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/audit")]
[Authorize(Policy = "FinanceAdmin")]
public class AuditController : ControllerBase
{
    private readonly AuditService _svc;

    public AuditController(AuditService svc) => _svc = svc;

    private Guid TenantId => Guid.Parse(User.FindFirstValue("tenant_id")!);

    [HttpGet("recent")]
    public async Task<IActionResult> Recent([FromQuery] int limit = 100, CancellationToken ct = default)
    {
        var items = await _svc.GetRecentAsync(TenantId, limit, ct);
        return Ok(items);
    }

    [HttpGet("entity/{entityType}/{entityId}")]
    public async Task<IActionResult> EntityHistory(string entityType, string entityId, CancellationToken ct = default)
    {
        var items = await _svc.GetEntityHistoryAsync(TenantId, entityType, entityId, ct);
        return Ok(items);
    }

    [HttpGet("user/{userId}")]
    public async Task<IActionResult> UserActivity(Guid userId, [FromQuery] int limit = 100, CancellationToken ct = default)
    {
        var items = await _svc.GetUserActivityAsync(TenantId, userId, limit, ct);
        return Ok(items);
    }
}
