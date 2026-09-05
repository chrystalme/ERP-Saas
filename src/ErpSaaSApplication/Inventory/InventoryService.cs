using ErpSaaSApplication.Inventory.Dtos;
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

    public async Task<Product> CreateProductAsync(Guid tenantId, string sku, string name, string? description = null, string unitOfMeasure = "EA", int? defaultReorderPoint = null, int? defaultMaxLevel = null, CancellationToken ct = default)
    {
        var p = new Product(tenantId, sku, name, description, unitOfMeasure, defaultReorderPoint, defaultMaxLevel);
        await _products.AddAsync(p, ct);
        return p;
    }

    public async Task<Product> UpdateProductAsync(Guid tenantId, Guid productId, string name, string? description, string? unitOfMeasure, int? defaultReorderPoint, int? defaultMaxLevel, CancellationToken ct = default)
    {
        var product = await _products.GetByIdAsync(productId, tenantId, ct)
            ?? throw new KeyNotFoundException("Product not found for tenant.");
        product.Update(name, description, unitOfMeasure, defaultReorderPoint, defaultMaxLevel);
        await _products.UpdateAsync(product, ct);
        return product;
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

    /// <summary>Called by Procurement when a PO is received. Updates WAC.</summary>
    public async Task ReceiveStockAsync(Guid tenantId, Guid productId, Guid warehouseId, int quantity, decimal unitCost, string? reference, CancellationToken ct = default)
    {
        if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity), "Quantity must be positive.");
        if (unitCost < 0) throw new ArgumentOutOfRangeException(nameof(unitCost), "Unit cost cannot be negative.");
        
        await EnsureExistsAsync(tenantId, productId, warehouseId, ct);
        var level = await GetOrCreateLevelAsync(tenantId, productId, warehouseId, ct);
        level.ReceiveStock(quantity, unitCost);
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

    public async Task UpdateReorderParametersAsync(Guid tenantId, Guid productId, Guid warehouseId, int? reorderPoint, int? maxLevel, CancellationToken ct = default)
    {
        var level = await _stock.GetAsync(tenantId, productId, warehouseId, ct)
            ?? throw new KeyNotFoundException("Stock level not found.");
        level.UpdateReorderParameters(reorderPoint, maxLevel);
        await _stock.UpdateAsync(level, ct);
    }

    public async Task<IReadOnlyList<Product>> ListProductsAsync(Guid tenantId, CancellationToken ct = default)
        => await _products.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<Warehouse>> ListWarehousesAsync(Guid tenantId, CancellationToken ct = default)
        => await _warehouses.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<StockLevelDetailDto>> ListStockLevelsAsync(Guid tenantId, CancellationToken ct = default)
        => await _stock.GetWithDetailsAsync(tenantId, ct);

    // Dashboard methods
    public async Task<InventoryDashboardDto> GetDashboardAsync(Guid tenantId, CancellationToken ct = default)
    {
        var kpisTask = GetKpisAsync(tenantId, ct);
        var valuationTask = GetValuationByWarehouseAsync(tenantId, ct);
        var turnoverTask = GetTurnoverTrendAsync(tenantId, ct);
        var lowStockTask = GetLowStockAsync(tenantId, ct);
        var outOfStockTask = GetOutOfStockAsync(tenantId, ct);
        var slowMovingTask = GetSlowMovingAsync(tenantId, ct);
        var recentMovementsTask = GetRecentMovementsAsync(tenantId, ct);
        var reorderTask = GetReorderRecommendationsAsync(tenantId, ct);

        await Task.WhenAll(kpisTask, valuationTask, turnoverTask, lowStockTask, outOfStockTask, slowMovingTask, recentMovementsTask, reorderTask);

        return new InventoryDashboardDto(
            await kpisTask,
            await valuationTask,
            await turnoverTask,
            await lowStockTask,
            await outOfStockTask,
            await slowMovingTask,
            await recentMovementsTask,
            await reorderTask
        );
    }

    private async Task<InventoryKpisDto> GetKpisAsync(Guid tenantId, CancellationToken ct)
    {
        var products = await _products.GetAllAsync(tenantId, ct);
        var warehouses = await _warehouses.GetAllAsync(tenantId, ct);
        var totalValue = await _stock.GetTotalValuationAsync(tenantId, ct);
        var lowStock = await _stock.GetLowStockAsync(tenantId, ct);
        var outOfStock = await _stock.GetOutOfStockAsync(tenantId, ct);
        var slowMoving = await _stock.GetSlowMovingAsync(tenantId, 90, ct);

        return new InventoryKpisDto(
            products.Count,
            warehouses.Count,
            totalValue,
            lowStock.Count,
            outOfStock.Count,
            slowMoving.Count
        );
    }

    private async Task<IReadOnlyList<StockValuationByWarehouseDto>> GetValuationByWarehouseAsync(Guid tenantId, CancellationToken ct)
    {
        var valuation = await _stock.GetValuationByWarehouseAsync(tenantId, ct);
        return valuation.Select(v => new StockValuationByWarehouseDto(v.WarehouseId, v.WarehouseCode, v.WarehouseName, v.TotalValue, v.UniqueSkus)).ToList();
    }

    private async Task<IReadOnlyList<StockTurnoverDto>> GetTurnoverTrendAsync(Guid tenantId, CancellationToken ct)
    {
        var turnover = await _stock.GetStockTurnoverAsync(tenantId, 12, ct);
        return turnover.Select(t => new StockTurnoverDto(
            $"{DateTime.UtcNow.AddMonths(-11):yyyy-MM}", 
            t.MovementsIn, t.MovementsOut, t.TurnoverRatio
        )).ToList();
    }

    private async Task<IReadOnlyList<StockLevelDetailDto>> GetLowStockAsync(Guid tenantId, CancellationToken ct)
    {
        var lowStock = await _stock.GetLowStockAsync(tenantId, ct);
        var details = await _stock.GetWithDetailsAsync(tenantId, ct);
        var lookup = details.ToDictionary(d => d.ProductId + "_" + d.WarehouseId);
        
        return lowStock.Select(ls => 
        {
            var key = ls.ProductId + "_" + ls.WarehouseId;
            if (lookup.TryGetValue(key, out var detail))
                return detail;
            return new StockLevelDetailDto(ls.ProductId, "", "", "", ls.WarehouseId, "", "", ls.Quantity, ls.ReorderPoint, ls.MaxLevel, 0, 0, "Low Stock");
        }).ToList();
    }

    private async Task<IReadOnlyList<StockLevelDetailDto>> GetOutOfStockAsync(Guid tenantId, CancellationToken ct)
    {
        var outOfStock = await _stock.GetOutOfStockAsync(tenantId, ct);
        var details = await _stock.GetWithDetailsAsync(tenantId, ct);
        var lookup = details.ToDictionary(d => d.ProductId + "_" + d.WarehouseId);
        
        return outOfStock.Select(os => 
        {
            var key = os.ProductId + "_" + os.WarehouseId;
            if (lookup.TryGetValue(key, out var detail))
                return detail;
            return new StockLevelDetailDto(os.ProductId, "", "", "", os.WarehouseId, "", "", os.Quantity, os.ReorderPoint, os.MaxLevel, 0, 0, "Out of Stock");
        }).ToList();
    }

    private async Task<IReadOnlyList<StockLevelDetailDto>> GetSlowMovingAsync(Guid tenantId, CancellationToken ct)
    {
        var slowMoving = await _stock.GetSlowMovingAsync(tenantId, 90, ct);
        return slowMoving.Select(sm => new StockLevelDetailDto(
            sm.ProductId, sm.ProductSku, sm.ProductName, "",
            sm.WarehouseId, sm.WarehouseCode, "",
            sm.Quantity, null, null, 0, 0, "Slow Moving"
        )).ToList();
    }

    private async Task<IReadOnlyList<StockMovementDto>> GetRecentMovementsAsync(Guid tenantId, CancellationToken ct)
    {
        var movements = await _movements.GetRecentAsync(tenantId, 20, ct);
        return movements.Select(m => new StockMovementDto(
            m.Id, m.ProductId, "", "", m.Quantity, m.Type.ToString(), 
            m.FromWarehouseId, null, m.ToWarehouseId, null, m.Reference, m.OccurredOn
        )).ToList();
    }

    private async Task<IReadOnlyList<ReorderRecommendationDto>> GetReorderRecommendationsAsync(Guid tenantId, CancellationToken ct)
    {
        var recommendations = await _stock.GetReorderRecommendationsAsync(tenantId, ct);
        return recommendations.Select(r => new ReorderRecommendationDto(
            r.ProductId, r.ProductSku, r.ProductName, "",
            r.WarehouseId, r.WarehouseCode,
            r.CurrentQty, r.ReorderPoint, r.MaxLevel, r.RecommendedQty, 0
        )).ToList();
    }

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