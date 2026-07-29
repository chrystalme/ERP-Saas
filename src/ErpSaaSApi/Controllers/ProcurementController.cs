using ErpSaaSApplication.Procurement;
using ErpSaaSApplication.Procurement.Dtos;
using ErpSaaSDomain.Procurement;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/procurement")]
[Authorize]
public class ProcurementController : ControllerBase
{
    private readonly ProcurementService _procurement;
    private readonly IHttpContextAccessor _ctx;

    public ProcurementController(ProcurementService procurement, IHttpContextAccessor ctx)
    {
        _procurement = procurement;
        _ctx = ctx;
    }

    private Guid TenantId => Guid.Parse(_ctx.HttpContext!.User.FindFirst("tenant_id")!.Value);

    [HttpPost("suppliers")]
    [Authorize(Policy = "ProcurementManager")]
    public async Task<IActionResult> CreateSupplier(CreateSupplierDto dto, CancellationToken ct)
    {
        var s = await _procurement.CreateSupplierAsync(TenantId, dto.Name, dto.ContactEmail, dto.CategoryId, ct);
        return CreatedAtAction(nameof(CreateSupplier), new { id = s.Id }, s);
    }

    [HttpPut("suppliers/{id:guid}")]
    [Authorize(Policy = "ProcurementManager")]
    public async Task<IActionResult> UpdateSupplier(Guid id, UpdateSupplierDto dto, CancellationToken ct)
    {
        var s = await _procurement.UpdateSupplierAsync(TenantId, id, dto.Name, dto.ContactEmail, dto.CategoryId, ct);
        return Ok(s);
    }

    [HttpGet("suppliers")]
    [Authorize(Policy = "ProcurementView")]
    public async Task<IActionResult> ListSuppliers(CancellationToken ct)
        => Ok(await _procurement.ListSuppliersAsync(TenantId, ct));

    [HttpPost("supplier-categories")]
    [Authorize(Policy = "ProcurementManager")]
    public async Task<IActionResult> CreateSupplierCategory(CreateSupplierCategoryDto dto, CancellationToken ct)
    {
        var c = await _procurement.CreateSupplierCategoryAsync(TenantId, dto.Name, dto.ParentCategoryId, ct);
        return CreatedAtAction(nameof(ListSupplierCategories), new { id = c.Id }, c);
    }

    [HttpGet("supplier-categories")]
    [Authorize(Policy = "ProcurementView")]
    public async Task<IActionResult> ListSupplierCategories(CancellationToken ct)
        => Ok(await _procurement.ListSupplierCategoriesAsync(TenantId, ct));

    [HttpPost("purchase-orders")]
    [Authorize(Policy = "ProcurementManager")]
    public async Task<IActionResult> CreatePo(CreatePoDto dto, CancellationToken ct)
    {
        var po = await _procurement.CreatePoAsync(TenantId, dto.PoNumber, dto.SupplierId, dto.Lines, dto.CurrencyCode, dto.ExchangeRate, ct);
        return CreatedAtAction(nameof(CreatePo), new { id = po.Id }, po);
    }

    [HttpGet("purchase-orders")]
    [Authorize(Policy = "ProcurementView")]
    public async Task<IActionResult> ListPurchaseOrders([FromQuery] string? status, CancellationToken ct)
    {
        if (!string.IsNullOrEmpty(status) && Enum.TryParse<PoStatus>(status, true, out var parsed))
            return Ok(await _procurement.ListByStatusAsync(TenantId, parsed, ct));
        return Ok(await _procurement.ListPurchaseOrdersAsync(TenantId, ct));
    }

    [HttpPost("purchase-orders/{id:guid}/approve")]
    [Authorize(Policy = "ProcurementManager")]
    public async Task<IActionResult> Approve(Guid id, CancellationToken ct)
    {
        await _procurement.ApprovePoAsync(TenantId, id, ct);
        return NoContent();
    }

    [HttpPost("purchase-orders/{id:guid}/receive")]
    [Authorize(Policy = "ProcurementManager")]
    public async Task<IActionResult> Receive(Guid id, [FromBody] ReceivePoDto dto, CancellationToken ct)
    {
        await _procurement.ReceivePoAsync(TenantId, id, dto.WarehouseId, ct);
        return NoContent();
    }

    [HttpPost("purchase-orders/{id:guid}/set-expected-date")]
    [Authorize(Policy = "ProcurementManager")]
    public async Task<IActionResult> SetExpectedDate(Guid id, [FromBody] SetExpectedDateDto dto, CancellationToken ct)
    {
        await _procurement.SetExpectedReceiptDateAsync(TenantId, id, dto.ExpectedReceiptDate, ct);
        return NoContent();
    }

    [HttpGet("dashboard")]
    [Authorize(Policy = "ProcurementView")]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
        => Ok(await _procurement.GetDashboardAsync(TenantId, ct));
}