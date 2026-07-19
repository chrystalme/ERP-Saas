using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Procurement;
using ErpSaaSDomain.Common;
using ErpSaaSDomain.Finance;
using ErpSaaSDomain.Hr;
using ErpSaaSDomain.Inventory;
using ErpSaaSDomain.Procurement;
using System.Collections.Concurrent;

namespace ErpSaaSPersistence.InMemory;

/// <summary>
/// Dev-only, process-local in-memory store shared across all in-memory
/// repositories. Keyed by entity Type then by Id. Used when ERP_USE_INMEMORY=1
/// so the request/response cycle runs without SQL Server. NOT for production.
/// </summary>
internal static class InMemoryStore
{
    private static readonly ConcurrentDictionary<Type, ConcurrentDictionary<Guid, Entity>> _tables = new();

    public static ConcurrentDictionary<Guid, Entity> ForType<T>() where T : Entity
        => _tables.GetOrAdd(typeof(T), _ => new ConcurrentDictionary<Guid, Entity>());

    public static T? Get<T>(Guid id, Guid tenantId) where T : Entity, ITenantScoped
        => ForType<T>().TryGetValue(id, out var e) && e is T t && t.TenantId == tenantId ? t : null;

    public static IReadOnlyList<T> All<T>(Guid tenantId) where T : Entity, ITenantScoped
        => ForType<T>().Values.OfType<T>().Where(e => e.TenantId == tenantId).ToList();

    public static void Put<T>(T entity) where T : Entity => ForType<T>()[entity.Id] = entity;
    public static void Remove(Guid id) => _tables.Values.ToList().ForEach(t => t.TryRemove(id, out _));
}


internal class InMemoryAccountRepository : IAccountRepository
{
    public Task<Account?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Account>(id, tenantId));
    public Task<IReadOnlyList<Account>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Account>(tenantId));
    public Task AddAsync(Account entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(Account entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<Account?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<Account>().Values.OfType<Account>().FirstOrDefault(a => a.TenantId == tenantId && a.Code == code));
}

internal class InMemoryJournalEntryRepository : IJournalEntryRepository
{
    public Task<JournalEntry?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<JournalEntry>(id, tenantId));
    public Task<IReadOnlyList<JournalEntry>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<JournalEntry>(tenantId));
    public Task AddAsync(JournalEntry entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(JournalEntry entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<IReadOnlyList<JournalEntry>> GetPostedAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult((IReadOnlyList<JournalEntry>)InMemoryStore.ForType<JournalEntry>().Values.OfType<JournalEntry>().Where(j => j.TenantId == tenantId && j.Status == JournalStatus.Posted).ToList());
    public Task<IReadOnlyList<ErpSaaSApplication.Finance.MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default)
    {
        var entries = InMemoryStore.ForType<JournalEntry>().Values.OfType<JournalEntry>()
            .Where(j => j.TenantId == tenantId && j.Status == JournalStatus.Posted)
            .ToList();
        var aggregates = entries
            .GroupBy(e => new { e.EntryDate.Year, e.EntryDate.Month })
            .Select(g => new ErpSaaSApplication.Finance.MonthlyAggregate(
                g.Key.Year, g.Key.Month,
                g.SelectMany(e => e.Lines).Where(l => l.Side == LineSide.Credit).Sum(l => l.Amount),
                g.SelectMany(e => e.Lines).Where(l => l.Side == LineSide.Debit).Sum(l => l.Amount)
            ))
            .OrderBy(m => m.Year).ThenBy(m => m.Month)
            .ToList();
        return Task.FromResult((IReadOnlyList<ErpSaaSApplication.Finance.MonthlyAggregate>)aggregates);
    }
}

internal class InMemoryInvoiceRepository : IInvoiceRepository
{
    public Task<Invoice?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Invoice>(id, tenantId));
    public Task<IReadOnlyList<Invoice>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Invoice>(tenantId));
    public Task AddAsync(Invoice entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(Invoice entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<IReadOnlyList<Invoice>> GetByStatusAsync(Guid tenantId, InvoiceStatus status, CancellationToken ct = default)
        => Task.FromResult((IReadOnlyList<Invoice>)InMemoryStore.ForType<Invoice>().Values.OfType<Invoice>().Where(i => i.TenantId == tenantId && i.Status == status).ToList());
}

internal class InMemoryProductRepository : IProductRepository
{
    public Task<Product?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Product>(id, tenantId));
    public Task<IReadOnlyList<Product>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Product>(tenantId));
    public Task AddAsync(Product entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(Product entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<Product?> GetBySkuAsync(Guid tenantId, string sku, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<Product>().Values.OfType<Product>().FirstOrDefault(p => p.TenantId == tenantId && p.Sku == sku));
}

internal class InMemoryWarehouseRepository : IWarehouseRepository
{
    public Task<Warehouse?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Warehouse>(id, tenantId));
    public Task<IReadOnlyList<Warehouse>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Warehouse>(tenantId));
    public Task AddAsync(Warehouse entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(Warehouse entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<Warehouse?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<Warehouse>().Values.OfType<Warehouse>().FirstOrDefault(w => w.TenantId == tenantId && w.Code == code));
}

internal class InMemoryStockLevelRepository : IStockLevelRepository
{
    public Task<StockLevel?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<StockLevel>(id, tenantId));
    public Task<IReadOnlyList<StockLevel>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<StockLevel>(tenantId));
    public Task AddAsync(StockLevel entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(StockLevel entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<StockLevel?> GetAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<StockLevel>().Values.OfType<StockLevel>().FirstOrDefault(s => s.TenantId == tenantId && s.ProductId == productId && s.WarehouseId == warehouseId));
}

internal class InMemoryStockMovementRepository : IStockMovementRepository
{
    public Task<StockMovement?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<StockMovement>(id, tenantId));
    public Task<IReadOnlyList<StockMovement>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<StockMovement>(tenantId));
    public Task AddAsync(StockMovement entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(StockMovement entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
}

internal class InMemorySupplierRepository : ISupplierRepository
{
    public Task<Supplier?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Supplier>(id, tenantId));
    public Task<IReadOnlyList<Supplier>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Supplier>(tenantId));
    public Task AddAsync(Supplier entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(Supplier entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<Supplier?> GetByNameAsync(Guid tenantId, string name, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<Supplier>().Values.OfType<Supplier>().FirstOrDefault(s => s.TenantId == tenantId && s.Name == name));
}

internal class InMemoryPurchaseOrderRepository : IPurchaseOrderRepository
{
    public Task<PurchaseOrder?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<PurchaseOrder>(id, tenantId));
    public Task<IReadOnlyList<PurchaseOrder>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<PurchaseOrder>(tenantId));
    public Task AddAsync(PurchaseOrder entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(PurchaseOrder entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<PurchaseOrder?> GetByNumberAsync(Guid tenantId, string number, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<PurchaseOrder>().Values.OfType<PurchaseOrder>().FirstOrDefault(p => p.TenantId == tenantId && p.PoNumber == number));
    public Task<IReadOnlyList<PurchaseOrder>> GetBySupplierAsync(Guid tenantId, Guid supplierId, CancellationToken ct = default)
        => Task.FromResult((IReadOnlyList<PurchaseOrder>)InMemoryStore.ForType<PurchaseOrder>().Values.OfType<PurchaseOrder>().Where(p => p.TenantId == tenantId && p.SupplierId == supplierId).ToList());
    public Task<IReadOnlyList<PurchaseOrder>> GetByStatusAsync(Guid tenantId, PoStatus status, CancellationToken ct = default)
        => Task.FromResult((IReadOnlyList<PurchaseOrder>)InMemoryStore.ForType<PurchaseOrder>().Values.OfType<PurchaseOrder>().Where(p => p.TenantId == tenantId && p.Status == status).ToList());
}

internal class InMemoryDepartmentRepository : IDepartmentRepository
{
    public Task<Department?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Department>(id, tenantId));
    public Task<IReadOnlyList<Department>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Department>(tenantId));
    public Task AddAsync(Department entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(Department entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<Department?> GetByNameAsync(Guid tenantId, string name, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<Department>().Values.OfType<Department>().FirstOrDefault(d => d.TenantId == tenantId && d.Name == name));
}

internal class InMemoryEmployeeRepository : IEmployeeRepository
{
    public Task<Employee?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Employee>(id, tenantId));
    public Task<IReadOnlyList<Employee>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Employee>(tenantId));
    public Task AddAsync(Employee entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(Employee entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<Employee?> GetByNumberAsync(Guid tenantId, string number, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.ForType<Employee>().Values.OfType<Employee>().FirstOrDefault(e => e.TenantId == tenantId && e.EmployeeNumber == number));
}

internal class InMemoryLeaveRequestRepository : ILeaveRequestRepository
{
    public Task<LeaveRequest?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<LeaveRequest>(id, tenantId));
    public Task<IReadOnlyList<LeaveRequest>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<LeaveRequest>(tenantId));
    public Task AddAsync(LeaveRequest entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(LeaveRequest entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
    public Task<IReadOnlyList<LeaveRequest>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default)
        => Task.FromResult((IReadOnlyList<LeaveRequest>)InMemoryStore.ForType<LeaveRequest>().Values.OfType<LeaveRequest>().Where(l => l.TenantId == tenantId && l.EmployeeId == employeeId).ToList());
}

internal class InMemoryPayrollRunRepository : IPayrollRunRepository
{
    public Task<PayrollRun?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<PayrollRun>(id, tenantId));
    public Task<IReadOnlyList<PayrollRun>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<PayrollRun>(tenantId));
    public Task AddAsync(PayrollRun entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task UpdateAsync(PayrollRun entity, CancellationToken ct = default) { InMemoryStore.Put(entity); return Task.CompletedTask; }
    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default) { InMemoryStore.Remove(id); return Task.CompletedTask; }
}
