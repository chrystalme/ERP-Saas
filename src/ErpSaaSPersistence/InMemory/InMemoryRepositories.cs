using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Inventory.Dtos;
using ErpSaaSApplication.Procurement;
using ErpSaaSApplication.Procurement.Dtos;
using ErpSaaSDomain.Common;
using ErpSaaSDomain.Finance;
using ErpSaaSDomain.Hr;
using ErpSaaSDomain.Inventory;
using ErpSaaSDomain.Procurement;
using System.Collections.Concurrent;

namespace ErpSaaSPersistence.InMemory;

public static class InMemoryStore
{
    private static readonly ConcurrentDictionary<string, object> _store = new();
    private static string Key<T>(Guid id, Guid tenantId) => $"{typeof(T).Name}:{tenantId}:{id}";

    public static void Put<T>(T entity) where T : Entity, ITenantScoped
        => _store[Key<T>(entity.Id, entity.TenantId)] = entity;

    public static T? Get<T>(Guid id, Guid tenantId) where T : Entity, ITenantScoped
        => _store.TryGetValue(Key<T>(id, tenantId), out var v) ? (T)v : null;

    public static IEnumerable<T> All<T>(Guid tenantId) where T : Entity, ITenantScoped
        => _store.Values.OfType<T>().Where(e => e.TenantId == tenantId);

    public static void Remove<T>(Guid id) where T : Entity, ITenantScoped
    {
        var keys = _store.Keys.Where(k => k.StartsWith($"{typeof(T).Name}:") && k.EndsWith($":{id}")).ToList();
        foreach (var k in keys) _store.TryRemove(k, out _);
    }
}

public class InMemoryExpenseClaimRepository : IExpenseClaimRepository
{
    public Task<ExpenseClaim?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<ExpenseClaim>(id, tenantId));

    public Task<IReadOnlyList<ExpenseClaim>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ExpenseClaim>>(InMemoryStore.All<ExpenseClaim>(tenantId).ToList());

    public Task<IReadOnlyList<ExpenseClaim>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ExpenseClaim>>(InMemoryStore.All<ExpenseClaim>(tenantId).Where(ec => ec.EmployeeId == employeeId).ToList());

    public Task<IReadOnlyList<ExpenseClaim>> GetByStatusAsync(Guid tenantId, ExpenseClaimStatus status, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ExpenseClaim>>(InMemoryStore.All<ExpenseClaim>(tenantId).Where(ec => ec.Status == status).ToList());

    public Task<ExpenseClaim?> GetByClaimNumberAsync(Guid tenantId, string claimNumber, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<ExpenseClaim>(tenantId).FirstOrDefault(ec => ec.ClaimNumber == claimNumber));

    public Task<bool> ClaimNumberExistsAsync(Guid tenantId, string claimNumber, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<ExpenseClaim>(tenantId).Any(ec => ec.ClaimNumber == claimNumber));

    public Task AddAsync(ExpenseClaim entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(ExpenseClaim entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(ExpenseClaim claim)
    {
        InMemoryStore.Put(claim);
        return Task.CompletedTask;
    }

    public Task InsertLineAsync(ExpenseClaimLine line)
    {
        // In-memory: lines are already stored in the claim's _lines list via HydrateLine
        // No separate storage needed for in-memory implementation
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<ExpenseClaim>(id);
        return Task.CompletedTask;
    }
}

public class InMemoryAccountRepository : IAccountRepository
{
    public Task<Account?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Account>(id, tenantId));

    public Task<IReadOnlyList<Account>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Account>>(InMemoryStore.All<Account>(tenantId).ToList());

    public Task AddAsync(Account entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Account entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<Account>(id);
        return Task.CompletedTask;
    }

    public Task<Account?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Account>(tenantId).FirstOrDefault(a => a.Code == code));

    public Task<IReadOnlyList<Account>> GetByTypeAsync(Guid tenantId, AccountType type, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Account>>(InMemoryStore.All<Account>(tenantId).Where(a => a.Type == type).ToList());

    public Task<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.TrialBalanceDto>> GetTrialBalanceAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.TrialBalanceDto>>(new List<ErpSaaSApplication.Finance.Dtos.TrialBalanceDto>());

    public Task<decimal> GetCashPositionAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(0m);

    public Task<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.AccountBalanceDto>> GetAccountBalancesAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.AccountBalanceDto>>(new List<ErpSaaSApplication.Finance.Dtos.AccountBalanceDto>());
}

public class InMemoryJournalEntryRepository : IJournalEntryRepository
{
    public Task<JournalEntry?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<JournalEntry>(id, tenantId));

    public Task<IReadOnlyList<JournalEntry>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<JournalEntry>>(InMemoryStore.All<JournalEntry>(tenantId).ToList());

    public Task AddAsync(JournalEntry entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(JournalEntry entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<JournalEntry>(id);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<JournalEntry>> GetPostedAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<JournalEntry>>(InMemoryStore.All<JournalEntry>(tenantId).Where(e => e.Status == JournalStatus.Posted).ToList());

    public Task<IReadOnlyList<JournalEntry>> GetDraftsAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<JournalEntry>>(InMemoryStore.All<JournalEntry>(tenantId).Where(e => e.Status == JournalStatus.Draft).ToList());

    public Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<MonthlyAggregate>>(new List<MonthlyAggregate>());

    public Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, DateTime fromDate, DateTime toDate, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<MonthlyAggregate>>(new List<MonthlyAggregate>());

    public Task<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.TopExpenseAccountDto>> GetTopExpenseAccountsAsync(Guid tenantId, int limit, DateTime? fromDate = null, DateTime? toDate = null, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.TopExpenseAccountDto>>(new List<ErpSaaSApplication.Finance.Dtos.TopExpenseAccountDto>());
}

public class InMemoryInvoiceRepository : IInvoiceRepository
{
    public Task<Invoice?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Invoice>(id, tenantId));

    public Task<IReadOnlyList<Invoice>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Invoice>>(InMemoryStore.All<Invoice>(tenantId).ToList());

    public Task AddAsync(Invoice entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Invoice entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<Invoice>(id);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<Invoice>> GetByStatusAsync(Guid tenantId, InvoiceStatus status, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Invoice>>(InMemoryStore.All<Invoice>(tenantId).Where(i => i.Status == status).ToList());

    public Task<IReadOnlyList<Invoice>> GetOverdueAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Invoice>>(InMemoryStore.All<Invoice>(tenantId).Where(i => i.Status == InvoiceStatus.Open && i.IssuedOn < DateTime.UtcNow.AddDays(-30)).ToList());

    public Task<IReadOnlyList<Invoice>> GetByDateRangeAsync(Guid tenantId, DateTime from, DateTime to, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Invoice>>(InMemoryStore.All<Invoice>(tenantId).Where(i => i.IssuedOn >= from && i.IssuedOn <= to).ToList());

    public Task<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.AgedPayableDto>> GetAgedPayablesAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.AgedPayableDto>>(new List<ErpSaaSApplication.Finance.Dtos.AgedPayableDto>());

    public Task<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.AgedReceivableDto>> GetAgedReceivablesAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Finance.Dtos.AgedReceivableDto>>(new List<ErpSaaSApplication.Finance.Dtos.AgedReceivableDto>());
}

public class InMemoryProductRepository : IProductRepository
{
    public Task<Product?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Product>(id, tenantId));

    public Task<IReadOnlyList<Product>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Product>>(InMemoryStore.All<Product>(tenantId).ToList());

    public Task AddAsync(Product entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Product entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<Product>(id);
        return Task.CompletedTask;
    }

    public Task<Product?> GetBySkuAsync(Guid tenantId, string sku, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<Product>(tenantId).FirstOrDefault(p => p.Sku == sku));
}

public class InMemoryWarehouseRepository : IWarehouseRepository
{
    public Task<Warehouse?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Warehouse>(id, tenantId));

    public Task<IReadOnlyList<Warehouse>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Warehouse>>(InMemoryStore.All<Warehouse>(tenantId).ToList());

    public Task AddAsync(Warehouse entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Warehouse entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<Warehouse>(id);
        return Task.CompletedTask;
    }
}

public class InMemoryStockLevelRepository : IStockLevelRepository
{
    public Task<StockLevel?> GetAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<StockLevel>(tenantId).FirstOrDefault(sl => sl.ProductId == productId && sl.WarehouseId == warehouseId));

    public Task<IReadOnlyList<StockLevel>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<StockLevel>>(InMemoryStore.All<StockLevel>(tenantId).ToList());

    public Task<StockLevel?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<StockLevel>(id, tenantId));

    public Task AddAsync(StockLevel entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(StockLevel entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<StockLevel>(id);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<StockLevel>> GetLowStockAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<StockLevel>>(InMemoryStore.All<StockLevel>(tenantId).Where(sl => sl.ReorderPoint.HasValue && sl.Quantity <= sl.ReorderPoint.Value).ToList());

    public Task<IReadOnlyList<StockLevel>> GetOutOfStockAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<StockLevel>>(InMemoryStore.All<StockLevel>(tenantId).Where(sl => sl.Quantity == 0).ToList());

    public Task<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockLevelDetailDto>> GetWithDetailsAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockLevelDetailDto>>(new List<ErpSaaSApplication.Inventory.Dtos.StockLevelDetailDto>());

    public Task<decimal> GetTotalValuationAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.All<StockLevel>(tenantId).Sum(sl => sl.Quantity * sl.AverageCost));

    public Task<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockValuationByWarehouseDto>> GetValuationByWarehouseAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockValuationByWarehouseDto>>(new List<ErpSaaSApplication.Inventory.Dtos.StockValuationByWarehouseDto>());

    public Task<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockTurnoverDto>> GetStockTurnoverAsync(Guid tenantId, int months, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockTurnoverDto>>(new List<ErpSaaSApplication.Inventory.Dtos.StockTurnoverDto>());

    public Task<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockLevelDetailDto>> GetSlowMovingAsync(Guid tenantId, int monthsNoMovement, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.StockLevelDetailDto>>(new List<ErpSaaSApplication.Inventory.Dtos.StockLevelDetailDto>());

    public Task<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.ReorderRecommendationDto>> GetReorderRecommendationsAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Inventory.Dtos.ReorderRecommendationDto>>(new List<ErpSaaSApplication.Inventory.Dtos.ReorderRecommendationDto>());
}

public class InMemoryStockMovementRepository : IStockMovementRepository
{
    public Task<StockMovement?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<StockMovement>(id, tenantId));

    public Task<IReadOnlyList<StockMovement>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<StockMovement>>(InMemoryStore.All<StockMovement>(tenantId).ToList());

    public Task AddAsync(StockMovement entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(StockMovement entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<StockMovement>(id);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<StockMovement>> GetByProductAsync(Guid tenantId, Guid productId, int limit, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<StockMovement>>(InMemoryStore.All<StockMovement>(tenantId).Where(sm => sm.ProductId == productId).Take(limit).ToList());

    public Task<IReadOnlyList<StockMovement>> GetRecentAsync(Guid tenantId, int limit, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<StockMovement>>(InMemoryStore.All<StockMovement>(tenantId).OrderByDescending(sm => sm.OccurredOn).Take(limit).ToList());

    public Task<IReadOnlyList<StockMovement>> GetByDateRangeAsync(Guid tenantId, DateTime from, DateTime to, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<StockMovement>>(InMemoryStore.All<StockMovement>(tenantId).Where(sm => sm.OccurredOn >= from && sm.OccurredOn <= to).ToList());
}

public class InMemorySupplierRepository : ISupplierRepository
{
    public Task<Supplier?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Supplier>(id, tenantId));

    public Task<IReadOnlyList<Supplier>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Supplier>>(InMemoryStore.All<Supplier>(tenantId).ToList());

    public Task AddAsync(Supplier entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Supplier entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<Supplier>(id);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.SupplierPerformanceDtoInternal>> GetSupplierPerformanceAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.SupplierPerformanceDtoInternal>>(new List<ErpSaaSApplication.Procurement.Dtos.SupplierPerformanceDtoInternal>());
}

public class InMemoryPurchaseOrderRepository : IPurchaseOrderRepository
{
    public Task<PurchaseOrder?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<PurchaseOrder>(id, tenantId));

    public Task<IReadOnlyList<PurchaseOrder>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<PurchaseOrder>>(InMemoryStore.All<PurchaseOrder>(tenantId).ToList());

    public Task AddAsync(PurchaseOrder entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(PurchaseOrder entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<PurchaseOrder>(id);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<PurchaseOrder>> GetByStatusAsync(Guid tenantId, PoStatus status, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<PurchaseOrder>>(InMemoryStore.All<PurchaseOrder>(tenantId).Where(po => po.Status == status).ToList());

    public Task<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.DraftPoDto>> GetDraftPOsAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.DraftPoDto>>(new List<ErpSaaSApplication.Procurement.Dtos.DraftPoDto>());

    public Task<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.ApprovedNotReceivedDto>> GetApprovedNotReceivedAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.ApprovedNotReceivedDto>>(new List<ErpSaaSApplication.Procurement.Dtos.ApprovedNotReceivedDto>());

    public Task<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.OverdueReceiptDto>> GetOverdueReceiptsAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.OverdueReceiptDto>>(new List<ErpSaaSApplication.Procurement.Dtos.OverdueReceiptDto>());

    public Task<decimal> GetCommittedSpendAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(0m);

    public Task<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.SpendByCategoryDtoInternal>> GetSpendByCategoryAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.SpendByCategoryDtoInternal>>(new List<ErpSaaSApplication.Procurement.Dtos.SpendByCategoryDtoInternal>());

    public Task<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.SpendByMonthDtoInternal>> GetSpendByMonthAsync(Guid tenantId, int months, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.SpendByMonthDtoInternal>>(new List<ErpSaaSApplication.Procurement.Dtos.SpendByMonthDtoInternal>());

    public Task<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.RecentPoActivityDtoInternal>> GetRecentActivityAsync(Guid tenantId, int limit, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<ErpSaaSApplication.Procurement.Dtos.RecentPoActivityDtoInternal>>(new List<ErpSaaSApplication.Procurement.Dtos.RecentPoActivityDtoInternal>());
}

public class InMemorySupplierCategoryRepository : ISupplierCategoryRepository
{
    public Task<SupplierCategory?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<SupplierCategory>(id, tenantId));

    public Task<IReadOnlyList<SupplierCategory>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<SupplierCategory>>(InMemoryStore.All<SupplierCategory>(tenantId).ToList());

    public Task AddAsync(SupplierCategory entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(SupplierCategory entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<SupplierCategory>(id);
        return Task.CompletedTask;
    }

    public Task<SupplierCategory> CreateAsync(Guid tenantId, string name, Guid? parentCategoryId, CancellationToken ct = default)
    {
        var category = new SupplierCategory(tenantId, name, null, parentCategoryId, 0);
        InMemoryStore.Put(category);
        return Task.FromResult(category);
    }

    public Task<SupplierCategory> UpdateAsync(Guid tenantId, Guid id, string name, Guid? parentCategoryId, CancellationToken ct = default)
    {
        var category = InMemoryStore.Get<SupplierCategory>(id, tenantId);
        if (category == null)
            throw new KeyNotFoundException("Supplier category not found for tenant.");
        category.Update(name, null, parentCategoryId, 0);
        InMemoryStore.Put(category);
        return Task.FromResult(category);
    }
}

public class InMemoryDepartmentRepository : IDepartmentRepository
{
    public Task<Department?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Department>(id, tenantId));

    public Task<IReadOnlyList<Department>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Department>>(InMemoryStore.All<Department>(tenantId).ToList());

    public Task AddAsync(Department entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Department entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<Department>(id);
        return Task.CompletedTask;
    }
}

public class InMemoryEmployeeRepository : IEmployeeRepository
{
    public Task<Employee?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<Employee>(id, tenantId));

    public Task<IReadOnlyList<Employee>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<Employee>>(InMemoryStore.All<Employee>(tenantId).ToList());

    public Task AddAsync(Employee entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(Employee entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<Employee>(id);
        return Task.CompletedTask;
    }
}

public class InMemoryLeaveRequestRepository : ILeaveRequestRepository
{
    public Task<LeaveRequest?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<LeaveRequest>(id, tenantId));

    public Task<IReadOnlyList<LeaveRequest>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<LeaveRequest>>(InMemoryStore.All<LeaveRequest>(tenantId).ToList());

    public Task AddAsync(LeaveRequest entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(LeaveRequest entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<LeaveRequest>(id);
        return Task.CompletedTask;
    }

    public Task<IReadOnlyList<LeaveRequest>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<LeaveRequest>>(InMemoryStore.All<LeaveRequest>(tenantId).Where(lr => lr.EmployeeId == employeeId).ToList());
}

public class InMemoryPayrollRunRepository : IPayrollRunRepository
{
    public Task<PayrollRun?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
        => Task.FromResult(InMemoryStore.Get<PayrollRun>(id, tenantId));

    public Task<IReadOnlyList<PayrollRun>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
        => Task.FromResult<IReadOnlyList<PayrollRun>>(InMemoryStore.All<PayrollRun>(tenantId).ToList());

    public Task AddAsync(PayrollRun entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task UpdateAsync(PayrollRun entity, CancellationToken ct = default)
    {
        InMemoryStore.Put(entity);
        return Task.CompletedTask;
    }

    public Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        InMemoryStore.Remove<PayrollRun>(id);
        return Task.CompletedTask;
    }
}