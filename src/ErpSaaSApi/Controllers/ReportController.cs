using ErpSaaSPersistence.Reports;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/reports")]
[Authorize(Policy = "FinanceView")]
public class ReportController : ControllerBase
{
    private readonly ReportService _svc;

    public ReportController(ReportService svc) => _svc = svc;

    private Guid TenantId => Guid.Parse(User.FindFirstValue("tenant_id")!);

    [HttpGet("trial-balance")]
    public async Task<IActionResult> TrialBalance([FromQuery] DateTime? asOfDate, CancellationToken ct = default)
    {
        var result = await _svc.GetTrialBalanceAsync(TenantId, asOfDate, ct);
        return Ok(result);
    }

    [HttpGet("balance-sheet")]
    public async Task<IActionResult> BalanceSheet([FromQuery] DateTime? asOfDate, CancellationToken ct = default)
    {
        var result = await _svc.GetBalanceSheetAsync(TenantId, asOfDate, ct);
        return Ok(result);
    }

    [HttpGet("income-statement")]
    public async Task<IActionResult> IncomeStatement([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate, CancellationToken ct = default)
    {
        var result = await _svc.GetIncomeStatementAsync(TenantId, startDate, endDate, ct);
        return Ok(result);
    }

    [HttpGet("stock-movements")]
    public async Task<IActionResult> StockMovements([FromQuery] DateTime? startDate, [FromQuery] DateTime? endDate, CancellationToken ct = default)
    {
        var result = await _svc.GetStockMovementsAsync(TenantId, startDate, endDate, ct);
        return Ok(result);
    }
}
