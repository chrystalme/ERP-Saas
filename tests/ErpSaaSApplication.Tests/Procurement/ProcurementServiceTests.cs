using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Procurement;
using ErpSaaSApplication.Procurement.Dtos;
using ErpSaaSDomain.Finance;
using ErpSaaSDomain.Inventory;
using ErpSaaSDomain.Procurement;
using Moq;
using Xunit;

namespace ErpSaaSApplication.Tests.Procurement;

public class ProcurementServiceTests
{
    private readonly Mock<ISupplierRepository> _suppliers = new();
    private readonly Mock<IPurchaseOrderRepository> _orders = new();
    private readonly Mock<ISupplierCategoryRepository> _categories = new();
    // Inner repos for InventoryService
    private readonly Mock<IProductRepository> _products = new();
    private readonly Mock<IWarehouseRepository> _warehouses = new();
    private readonly Mock<IStockLevelRepository> _stock = new();
    private readonly Mock<IStockMovementRepository> _movements = new();
    // Inner repos for FinanceService
    private readonly Mock<IAccountRepository> _accounts = new();
    private readonly Mock<IJournalEntryRepository> _entries = new();
    private readonly Mock<IInvoiceRepository> _invoices = new();
    private readonly ProcurementService _svc;
    private static readonly Guid Tenant = Guid.NewGuid();

    public ProcurementServiceTests()
    {
        var inventory = new InventoryService(_products.Object, _warehouses.Object, _stock.Object, _movements.Object);
        var finance = new FinanceService(_accounts.Object, _entries.Object, _invoices.Object);
        _svc = new ProcurementService(_suppliers.Object, _orders.Object, _categories.Object, inventory, finance);
    }

    [Fact]
    public async Task CreatePoAsync_rejects_unknown_supplier()
    {
        _suppliers.Setup(r => r.GetByIdAsync(It.IsAny<Guid>(), Tenant, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Supplier?)null);

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            _svc.CreatePoAsync(Tenant, "PO-1", Guid.NewGuid(), new List<PoLineDto>()));
    }

    [Fact]
    public async Task ReceivePoAsync_requires_approved_po()
    {
        var po = new PurchaseOrder(Tenant, "PO-1", Guid.NewGuid()); // Draft
        _orders.Setup(r => r.GetByIdAsync(po.Id, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(po);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _svc.ReceivePoAsync(Tenant, po.Id, Guid.NewGuid()));
    }

    [Fact]
    public async Task ReceivePoAsync_calls_inventory_receive_and_finance_post()
    {
        var supplier = Guid.NewGuid();
        var product = Guid.NewGuid();
        var warehouse = Guid.NewGuid();
        var po = new PurchaseOrder(Tenant, "PO-1", supplier);
        po.AddLine(product, 5, 10m);
        po.Approve();

        _orders.Setup(r => r.GetByIdAsync(po.Id, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(po);
        _products.Setup(r => r.GetByIdAsync(product, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(new Product(Tenant, "SKU", "P"));
        _warehouses.Setup(r => r.GetByIdAsync(warehouse, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(new Warehouse(Tenant, "W", "W"));
        _stock.Setup(r => r.GetAsync(Tenant, product, warehouse, It.IsAny<CancellationToken>())).ReturnsAsync(new StockLevel(Tenant, product, warehouse, 0));
        _accounts.Setup(r => r.GetAllAsync(Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(new List<Account>());
        _accounts.Setup(r => r.GetByIdAsync(It.IsAny<Guid>(), Tenant, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Guid id, Guid t, CancellationToken _) => new Account(t, "X", "X", AccountType.Asset) { Id = id });
        _accounts.Setup(r => r.AddAsync(It.IsAny<Account>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        _entries.Setup(r => r.AddAsync(It.IsAny<JournalEntry>(), It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);

        await _svc.ReceivePoAsync(Tenant, po.Id, warehouse);

        _stock.Verify(s => s.UpdateAsync(It.IsAny<StockLevel>(), It.IsAny<CancellationToken>()), Times.Once);
        _entries.Verify(e => e.AddAsync(It.IsAny<JournalEntry>(), It.IsAny<CancellationToken>()), Times.Once);
    }
}