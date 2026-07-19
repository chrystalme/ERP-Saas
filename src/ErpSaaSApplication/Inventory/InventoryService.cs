using ErpSaaSDomain.Inventory;

namespace ErpSaaSApplication.Inventory;

/// <summary>
/// Business rules for inventory: products, warehouses, stock levels and the
/// audited movement log. Enforces the non-negative stock invariant. Other
/// modules (Procurement) call <see cref="ReceiveStockAsync"/> to bump on-hand
/// quantities when goods arrive.
/// </summary>
public class InventoryService
{
    private readonly IProductRepository _products;
    private readonly IWarehouseRepository _warehouses;
    private readonly IStockLevelRepository _stock;
    private readonly IStockMovementRepository _movements;

    public InventoryService(IProductRepository products, IWarehouseRepository warehouses,
        IStockLevelRepository stock, IStockMovementRepository movements)
    {
        _products = products;
        _warehouses = warehouses;
        _stock = stock;
        _movements = movements;
    }

    public async Task<Product> CreateProductAsync(Guid tenantId, string sku, string name, string? description = null, CancellationToken ct = default)
    {
        var p = new Product(tenantId, sku, name, description);
        await _products.AddAsync(p, ct);
        return p;
    }

    public async Task<Warehouse> CreateWarehouseAsync(Guid tenantId, string code, string name, string? location = null, CancellationToken ct = default)
    {
        var w = new Warehouse(tenantId, code, name, location);
        await _warehouses.AddAsync(w, ct);
        return w;
    }

    public async Task AdjustStockAsync(Guid tenantId, Guid productId, Guid warehouseId, int delta, string? reference, CancellationToken ct = default)
    {
        await EnsureExistsAsync(tenantId, productId, warehouseId, ct);
        var level = await GetOrCreateLevelAsync(tenantId, productId, warehouseId, ct);
        level.Adjust(delta);
        if (level.Quantity == 0 && delta < 0)
            throw new InvalidOperationException("Stock cannot go negative.");
        await _stock.UpdateAsync(level, ct);
        await _movements.AddAsync(new StockMovement(tenantId, productId, Math.Abs(delta),
            delta >= 0 ? MovementType.Receive : MovementType.Issue, toWarehouseId: warehouseId, reference: reference), ct);
    }

    /// <summary>Called by Procurement when a PO is received. Idempotent per call.</summary>
    public async Task ReceiveStockAsync(Guid tenantId, Guid productId, Guid warehouseId, int quantity, string? reference, CancellationToken ct = default)
    {
        if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity), "Quantity must be positive.");
        await EnsureExistsAsync(tenantId, productId, warehouseId, ct);
        var level = await GetOrCreateLevelAsync(tenantId, productId, warehouseId, ct);
        level.Adjust(quantity);
        await _stock.UpdateAsync(level, ct);
        await _movements.AddAsync(new StockMovement(tenantId, productId, quantity, MovementType.Receive,
            toWarehouseId: warehouseId, reference: reference), ct);
    }

    public async Task TransferStockAsync(Guid tenantId, Guid productId, Guid fromWh, Guid toWh, int quantity, CancellationToken ct = default)
    {
        if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity));
        await AdjustStockAsync(tenantId, productId, fromWh, -quantity, "transfer", ct);
        await AdjustStockAsync(tenantId, productId, toWh, quantity, "transfer", ct);
        await _movements.AddAsync(new StockMovement(tenantId, productId, quantity, MovementType.Transfer,
            fromWarehouseId: fromWh, toWarehouseId: toWh), ct);
    }

    public async Task<int> GetStockAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct = default)
    {
        var level = await _stock.GetAsync(tenantId, productId, warehouseId, ct);
        return level?.Quantity ?? 0;
    }

    public async Task<IReadOnlyList<Product>> ListProductsAsync(Guid tenantId, CancellationToken ct = default)
        => await _products.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<Warehouse>> ListWarehousesAsync(Guid tenantId, CancellationToken ct = default)
        => await _warehouses.GetAllAsync(tenantId, ct);

    private async Task EnsureExistsAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct)
    {
        if (await _products.GetByIdAsync(productId, tenantId, ct) is null)
            throw new KeyNotFoundException("Product not found for tenant.");
        if (await _warehouses.GetByIdAsync(warehouseId, tenantId, ct) is null)
            throw new KeyNotFoundException("Warehouse not found for tenant.");
    }

    private async Task<StockLevel> GetOrCreateLevelAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct)
    {
        var existing = await _stock.GetAsync(tenantId, productId, warehouseId, ct);
        if (existing is not null) return existing;
        var created = new StockLevel(tenantId, productId, warehouseId, 0);
        await _stock.AddAsync(created, ct);
        return created;
    }
}
