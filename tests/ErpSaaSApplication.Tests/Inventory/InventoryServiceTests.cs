using ErpSaaSApplication.Inventory;
using ErpSaaSDomain.Inventory;
using Moq;
using Xunit;

namespace ErpSaaSApplication.Tests.Inventory;

public class InventoryServiceTests
{
    private readonly Mock<IProductRepository> _products = new();
    private readonly Mock<IWarehouseRepository> _warehouses = new();
    private readonly Mock<IStockLevelRepository> _stock = new();
    private readonly Mock<IStockMovementRepository> _movements = new();
    private readonly InventoryService _svc;
    private static readonly Guid Tenant = Guid.NewGuid();

    public InventoryServiceTests()
    {
        _svc = new InventoryService(_products.Object, _warehouses.Object, _stock.Object, _movements.Object);
    }

    private void ExistingProductAndWarehouse(Guid p, Guid w)
    {
        _products.Setup(r => r.GetByIdAsync(p, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(new Product(Tenant, "SKU", "P"));
        _warehouses.Setup(r => r.GetByIdAsync(w, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(new Warehouse(Tenant, "W", "W"));
    }

    [Fact]
    public async Task AdjustStockAsync_blocks_negative_stock()
    {
        var p = Guid.NewGuid(); var w = Guid.NewGuid();
        ExistingProductAndWarehouse(p, w);
        _stock.Setup(r => r.GetAsync(Tenant, p, w, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StockLevel(Tenant, p, w, 5));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _svc.AdjustStockAsync(Tenant, p, w, -10, "test"));
    }

    [Fact]
    public async Task AdjustStockAsync_allows_valid_adjustment_and_logs_movement()
    {
        var p = Guid.NewGuid(); var w = Guid.NewGuid();
        ExistingProductAndWarehouse(p, w);
        _stock.Setup(r => r.GetAsync(Tenant, p, w, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new StockLevel(Tenant, p, w, 5));

        StockMovement? mv = null;
        _movements.Setup(r => r.AddAsync(It.IsAny<StockMovement>(), It.IsAny<CancellationToken>()))
            .Callback<StockMovement, CancellationToken>((m, _) => mv = m).Returns(Task.CompletedTask);

        await _svc.AdjustStockAsync(Tenant, p, w, 3, "restock");

        Assert.NotNull(mv);
        Assert.Equal(MovementType.Receive, mv!.Type);
        Assert.Equal(3, mv.Quantity);
    }

    [Fact]
    public async Task ReceiveStockAsync_increments_stock()
    {
        var p = Guid.NewGuid(); var w = Guid.NewGuid();
        ExistingProductAndWarehouse(p, w);
        var level = new StockLevel(Tenant, p, w, 0);
        _stock.Setup(r => r.GetAsync(Tenant, p, w, It.IsAny<CancellationToken>())).ReturnsAsync(level);

        await _svc.ReceiveStockAsync(Tenant, p, w, 12, 10m, "PO-1");

        Assert.Equal(12, level.Quantity);
    }

    [Fact]
    public async Task TransferStockAsync_moves_between_warehouses()
    {
        var p = Guid.NewGuid(); var w1 = Guid.NewGuid(); var w2 = Guid.NewGuid();
        ExistingProductAndWarehouse(p, w1);
        ExistingProductAndWarehouse(p, w2);
        var l1 = new StockLevel(Tenant, p, w1, 0);
        var l2 = new StockLevel(Tenant, p, w2, 0);
        _stock.Setup(r => r.GetAsync(Tenant, p, w1, It.IsAny<CancellationToken>())).ReturnsAsync(l1);
        _stock.Setup(r => r.GetAsync(Tenant, p, w2, It.IsAny<CancellationToken>())).ReturnsAsync(l2);

        await _svc.ReceiveStockAsync(Tenant, p, w1, 10, 10m, "seed");
        await _svc.TransferStockAsync(Tenant, p, w1, w2, 4, CancellationToken.None);

        Assert.Equal(6, l1.Quantity);
        Assert.Equal(4, l2.Quantity);
    }
}
