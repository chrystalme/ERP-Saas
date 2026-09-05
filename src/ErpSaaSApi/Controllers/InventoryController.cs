using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Inventory.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/inventory")]
[Authorize]
public class InventoryController : ControllerBase
{
    private readonly InventoryService _inventory;
    private readonly IHttpContextAccessor _ctx;

    public InventoryController(InventoryService inventory, IHttpContextAccessor ctx)
    {
        _inventory = inventory;
        _ctx = ctx;
    }

    private Guid TenantId => Guid.Parse(_ctx.HttpContext!.User.FindFirst("tenant_id")!.Value);

    [HttpPost("products")]
    public async Task<IActionResult> CreateProduct(CreateProductDto dto, CancellationToken ct)
    {
        var p = await _inventory.CreateProductAsync(TenantId, dto.Sku, dto.Name, dto.Description, dto.UnitOfMeasure, dto.DefaultReorderPoint, dto.DefaultMaxLevel, ct);
        return CreatedAtAction(nameof(ListProducts), new { id = p.Id }, p);
    }

    [HttpPut("products/{id:guid}")]
    public async Task<IActionResult> UpdateProduct(Guid id, UpdateProductDto dto, CancellationToken ct)
    {
        var p = await _inventory.UpdateProductAsync(TenantId, id, dto.Name, dto.Description, dto.UnitOfMeasure, dto.DefaultReorderPoint, dto.DefaultMaxLevel, ct);
        return Ok(p);
    }

    [HttpGet("products")]
    public async Task<IActionResult> ListProducts(CancellationToken ct)
        => Ok(await _inventory.ListProductsAsync(TenantId, ct));

    [HttpPost("warehouses")]
    public async Task<IActionResult> CreateWarehouse(CreateWarehouseDto dto, CancellationToken ct)
    {
        var w = await _inventory.CreateWarehouseAsync(TenantId, dto.Code, dto.Name, dto.Location, ct);
        return CreatedAtAction(nameof(ListWarehouses), new { id = w.Id }, w);
    }

    [HttpGet("warehouses")]
    public async Task<IActionResult> ListWarehouses(CancellationToken ct)
        => Ok(await _inventory.ListWarehousesAsync(TenantId, ct));

    [HttpPost("adjust")]
    public async Task<IActionResult> Adjust(StockAdjustmentDto dto, CancellationToken ct)
    {
        await _inventory.AdjustStockAsync(TenantId, dto.ProductId, dto.WarehouseId, dto.Delta, dto.Reference, ct);
        return NoContent();
    }

    [HttpPost("transfer")]
    public async Task<IActionResult> Transfer([FromBody] TransferStockDto dto, CancellationToken ct)
    {
        await _inventory.TransferStockAsync(TenantId, dto.ProductId, dto.FromWarehouseId, dto.ToWarehouseId, dto.Quantity, ct);
        return NoContent();
    }

    [HttpPost("receive")]
    public async Task<IActionResult> Receive(ReceiveStockDto dto, CancellationToken ct)
    {
        await _inventory.ReceiveStockAsync(TenantId, dto.ProductId, dto.WarehouseId, dto.Quantity, dto.UnitCost, dto.Reference, ct);
        return NoContent();
    }

    [HttpPost("reorder-params")]
    public async Task<IActionResult> UpdateReorderParams(UpdateReorderParamsDto dto, CancellationToken ct)
    {
        await _inventory.UpdateReorderParametersAsync(TenantId, dto.ProductId, dto.WarehouseId, dto.ReorderPoint, dto.MaxLevel, ct);
        return NoContent();
    }

    [HttpGet("stock")]
    public async Task<IActionResult> GetStock([FromQuery] Guid productId, [FromQuery] Guid warehouseId, CancellationToken ct)
        => Ok(new { productId, warehouseId, quantity = await _inventory.GetStockAsync(TenantId, productId, warehouseId, ct) });

    [HttpGet("stock-levels")]
    public async Task<IActionResult> GetStockLevels(CancellationToken ct)
        => Ok(await _inventory.ListStockLevelsAsync(TenantId, ct));

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
        => Ok(await _inventory.GetDashboardAsync(TenantId, ct));
}