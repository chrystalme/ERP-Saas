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
        var p = await _inventory.CreateProductAsync(TenantId, dto.Sku, dto.Name, dto.Description, ct);
        return CreatedAtAction(nameof(CreateProduct), new { id = p.Id }, p);
    }

    [HttpGet("products")]
    public async Task<IActionResult> ListProducts(CancellationToken ct)
        => Ok(await _inventory.ListProductsAsync(TenantId, ct));

    [HttpPost("warehouses")]
    public async Task<IActionResult> CreateWarehouse(CreateWarehouseDto dto, CancellationToken ct)
    {
        var w = await _inventory.CreateWarehouseAsync(TenantId, dto.Code, dto.Name, dto.Location, ct);
        return CreatedAtAction(nameof(CreateWarehouse), new { id = w.Id }, w);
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
    public async Task<IActionResult> Transfer([FromBody] TransferDto dto, CancellationToken ct)
    {
        await _inventory.TransferStockAsync(TenantId, dto.ProductId, dto.FromWarehouseId, dto.ToWarehouseId, dto.Quantity, ct);
        return NoContent();
    }

    [HttpGet("stock")]
    public async Task<IActionResult> GetStock([FromQuery] Guid productId, [FromQuery] Guid warehouseId, CancellationToken ct)
        => Ok(new { productId, warehouseId, quantity = await _inventory.GetStockAsync(TenantId, productId, warehouseId, ct) });

    public record TransferDto(Guid ProductId, Guid FromWarehouseId, Guid ToWarehouseId, int Quantity);
}
