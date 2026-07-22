using ErpSaaSDomain.Common;
using ErpSaaSDomain.Inventory;

namespace ErpSaaSApplication.Inventory;

public interface IProductRepository : IRepository<Product>
{
    Task<IReadOnlyList<Product>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<Product?> GetBySkuAsync(Guid tenantId, string sku, CancellationToken ct = default);
}

public interface IWarehouseRepository : IRepository<Warehouse>
{
    Task<IReadOnlyList<Warehouse>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
}

public interface IStockLevelRepository : IRepository<StockLevel>
{
    Task<StockLevel?> GetAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct = default);
    Task<IReadOnlyList<StockLevel>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<StockLevel>> GetLowStockAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<StockLevel>> GetOutOfStockAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Inventory.Dtos.StockLevelDetailDto>> GetWithDetailsAsync(Guid tenantId, CancellationToken ct = default);
    Task<decimal> GetTotalValuationAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Inventory.Dtos.StockValuationByWarehouseDto>> GetValuationByWarehouseAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Inventory.Dtos.StockTurnoverDto>> GetStockTurnoverAsync(Guid tenantId, int months, CancellationToken ct = default);
    Task<IReadOnlyList<Inventory.Dtos.StockLevelDetailDto>> GetSlowMovingAsync(Guid tenantId, int monthsNoMovement, CancellationToken ct = default);
    Task<IReadOnlyList<Inventory.Dtos.ReorderRecommendationDto>> GetReorderRecommendationsAsync(Guid tenantId, CancellationToken ct = default);
}

public interface IStockMovementRepository : IRepository<StockMovement>
{
    Task<IReadOnlyList<StockMovement>> GetByProductAsync(Guid tenantId, Guid productId, int limit, CancellationToken ct = default);
    Task<IReadOnlyList<StockMovement>> GetRecentAsync(Guid tenantId, int limit, CancellationToken ct = default);
    Task<IReadOnlyList<StockMovement>> GetByDateRangeAsync(Guid tenantId, DateTime from, DateTime to, CancellationToken ct = default);
}