using ErpSaaSDomain.Common;
using ErpSaaSDomain.Inventory;

namespace ErpSaaSApplication.Inventory;

public interface IProductRepository : IRepository<Product> { }
public interface IWarehouseRepository : IRepository<Warehouse> { }
public interface IStockLevelRepository : IRepository<StockLevel>
{
    Task<StockLevel?> GetAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct = default);
}
public interface IStockMovementRepository : IRepository<StockMovement> { }
