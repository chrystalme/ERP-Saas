using Dapper;
using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Inventory.Dtos;
using ErpSaaSApplication.Procurement;
using ErpSaaSApplication.Procurement.Dtos;
using ErpSaaSPersistence;
using Microsoft.Data.SqlClient;
using Xunit;

namespace ErpSaaSApi.IntegrationTests;

/// <summary>
/// End-to-end test exercising the full stack against a real SQL Server:
/// a purchase order is received, which must (a) bump inventory stock and
/// (b) post a balanced finance journal entry. Proves the cross-module wiring.
///
/// Connection string is read from the ERP_SAAS_CONNSTR environment variable,
/// defaulting to the local Docker SQL Server instance.
/// </summary>
public class CrossModuleIntegrationTests : IAsyncLifetime
{
    private readonly SqlConnectionFactory _db;
    private readonly FinanceService _finance;
    private readonly InventoryService _inventory;
    private readonly ProcurementService _procurement;
    private readonly HrService _hr;
    private readonly Guid _tenant = Guid.NewGuid();

    public CrossModuleIntegrationTests()
    {
        var conn = Environment.GetEnvironmentVariable("ERP_SAAS_CONNSTR")
            ?? "Server=localhost,1433;Database=ErpSaas;User Id=sa;Password=REPLACE_WITH_LOCAL_SA_PASSWORD;TrustServerCertificate=True;";
        _db = new SqlConnectionFactory(conn);
        _finance = new FinanceService(
            new ErpSaaSPersistence.Finance.AccountRepository(_db),
            new ErpSaaSPersistence.Finance.JournalEntryRepository(_db),
            new ErpSaaSPersistence.Finance.InvoiceRepository(_db));
        _inventory = new InventoryService(
            new ErpSaaSPersistence.Inventory.ProductRepository(_db),
            new ErpSaaSPersistence.Inventory.WarehouseRepository(_db),
            new ErpSaaSPersistence.Inventory.StockLevelRepository(_db),
            new ErpSaaSPersistence.Inventory.StockMovementRepository(_db));
        _procurement = new ProcurementService(
            new ErpSaaSPersistence.Procurement.SupplierRepository(_db),
            new ErpSaaSPersistence.Procurement.PurchaseOrderRepository(_db),
            _inventory, _finance);
        _hr = new HrService(
            new ErpSaaSPersistence.Hr.DepartmentRepository(_db),
            new ErpSaaSPersistence.Hr.EmployeeRepository(_db),
            new ErpSaaSPersistence.Hr.LeaveRequestRepository(_db),
            new ErpSaaSPersistence.Hr.PayrollRunRepository(_db));
    }

    public async Task InitializeAsync()
    {
        var sql = await System.IO.File.ReadAllTextAsync(
            Path.Combine(Environment.CurrentDirectory, "..", "..", "..", "..", "..", "scripts", "0001_schema.sql"));
        await DbSchemaApplier.ApplyAsync(_db, sql);
        // Ensure a tenant row exists for this test run.
        await using var conn = await _db.CreateConnectionAsync();
        await conn.ExecuteAsync(
            "IF NOT EXISTS (SELECT 1 FROM erp.Tenants WHERE Id=@id) INSERT INTO erp.Tenants (Id,Name,CreatedAt) VALUES (@id,'IT',SYSUTCDATETIME())",
            new { id = _tenant });
    }

    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task PurchaseOrder_receive_updates_inventory_and_posts_journal()
    {
        // Arrange: product, warehouse, supplier
        var product = await _inventory.CreateProductAsync(_tenant, "IT-PROD", "Integrated Widget");
        var warehouse = await _inventory.CreateWarehouseAsync(_tenant, "IT-WH", "Test WH");
        var supplier = await _procurement.CreateSupplierAsync(_tenant, "IT Supplies");

        // Act: create + approve + receive PO for 10 units @ $20
        var po = await _procurement.CreatePoAsync(_tenant, "IT-PO-1", supplier.Id,
            new List<PoLineDto> { new(product.Id, 10, 20m) });
        await _procurement.ApprovePoAsync(_tenant, po.Id);
        await _procurement.ReceivePoAsync(_tenant, po.Id, warehouse.Id);

        // Assert: inventory went up
        var stock = await _inventory.GetStockAsync(_tenant, product.Id, warehouse.Id);
        Assert.Equal(10, stock);

        // Assert: a balanced journal entry was posted (debit Inventory = credit AP = 200)
        var posted = await _finance.ListPostedEntriesAsync(_tenant);
        var entry = posted.SingleOrDefault(e => e.Reference == $"PO-{po.PoNumber}");
        Assert.NotNull(entry);
        var debits = entry!.Lines.Where(l => l.Side == ErpSaaSDomain.Finance.LineSide.Debit).Sum(l => l.Amount);
        var credits = entry.Lines.Where(l => l.Side == ErpSaaSDomain.Finance.LineSide.Credit).Sum(l => l.Amount);
        Assert.Equal(200m, debits);
        Assert.Equal(200m, credits);
    }

    [Fact]
    public async Task Hr_payroll_sums_salaries()
    {
        await _hr.CreateDepartmentAsync(_tenant, "IT Dept");
        await _hr.CreateEmployeeAsync(_tenant, "IT-E1", "Alice", 3000m);
        await _hr.CreateEmployeeAsync(_tenant, "IT-E2", "Bob", 4000m);
        var run = await _hr.RunPayrollAsync(_tenant, 7, 2026);
        Assert.Equal(7000m, run.TotalPaid);
        Assert.Equal(2, run.EmployeeCount);
    }

    internal static class DbSchemaApplier
    {
        public static async Task ApplyAsync(SqlConnectionFactory db, string script)
        {
            await using var conn = await db.CreateConnectionAsync();
            // GO may be on its own line with CRLF or LF; normalize then split.
            var normalized = script.Replace("\r\n", "\n");
            var batches = normalized.Split(new[] { "\nGO\n", "\nGO\r", "\nGO" }, StringSplitOptions.RemoveEmptyEntries);
            foreach (var batch in batches)
            {
                var trimmed = batch.Trim();
                if (string.IsNullOrWhiteSpace(trimmed)) continue;
                await conn.ExecuteAsync(trimmed);
            }
        }
    }
}
