using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Inventory.Dtos;
using ErpSaaSApplication.Procurement.Dtos;
using ErpSaaSDomain.Finance;
using ErpSaaSDomain.Procurement;

namespace ErpSaaSApplication.Procurement;

/// <summary>
/// Purchase-order lifecycle. On receipt it orchestrates two side effects via
/// sibling module services (no direct DB coupling): increments inventory stock
/// and posts a balanced finance journal entry representing the payable.
/// </summary>
public class ProcurementService
{
    private readonly ISupplierRepository _suppliers;
    private readonly IPurchaseOrderRepository _orders;
    private readonly ISupplierCategoryRepository _categories;
    private readonly InventoryService _inventory;
    private readonly FinanceService _finance;

    public ProcurementService(ISupplierRepository suppliers, IPurchaseOrderRepository orders,
        ISupplierCategoryRepository categories, InventoryService inventory, FinanceService finance)
    {
        _suppliers = suppliers;
        _orders = orders;
        _categories = categories;
        _inventory = inventory;
        _finance = finance;
    }

    public async Task<Supplier> CreateSupplierAsync(Guid tenantId, string name, string? contactEmail = null, Guid? categoryId = null, CancellationToken ct = default)
    {
        var s = new Supplier(tenantId, name, contactEmail, categoryId);
        await _suppliers.AddAsync(s, ct);
        return s;
    }

    public async Task<Supplier> UpdateSupplierAsync(Guid tenantId, Guid id, string name, string? contactEmail, Guid? categoryId, CancellationToken ct = default)
    {
        var supplier = await _suppliers.GetByIdAsync(id, tenantId, ct)
            ?? throw new KeyNotFoundException("Supplier not found for tenant.");
        supplier.Update(name, contactEmail, categoryId);
        await _suppliers.UpdateAsync(supplier, ct);
        return supplier;
    }

    public async Task<PurchaseOrder> CreatePoAsync(Guid tenantId, string poNumber, Guid supplierId, IEnumerable<PoLineDto> lines, string currencyCode = "USD", decimal exchangeRate = 1.0m, CancellationToken ct = default)
    {
        if (await _suppliers.GetByIdAsync(supplierId, tenantId, ct) is null)
            throw new KeyNotFoundException("Supplier not found for tenant.");
        var po = new PurchaseOrder(tenantId, poNumber, supplierId, currencyCode, exchangeRate);
        foreach (var l in lines)
            po.AddLine(l.ProductId, l.Quantity, l.UnitPrice);
        await _orders.AddAsync(po, ct);
        return po;
    }

    public async Task ApprovePoAsync(Guid tenantId, Guid id, CancellationToken ct = default)
    {
        var po = await _orders.GetByIdAsync(id, tenantId, ct) ?? throw new KeyNotFoundException("PO not found.");
        po.Approve();
        await _orders.UpdateAsync(po, ct);
    }

    public async Task SetExpectedReceiptDateAsync(Guid tenantId, Guid id, DateTime expectedDate, CancellationToken ct = default)
    {
        var po = await _orders.GetByIdAsync(id, tenantId, ct) ?? throw new KeyNotFoundException("PO not found.");
        po.SetExpectedReceiptDate(expectedDate);
        await _orders.UpdateAsync(po, ct);
    }

    /// <summary>
    /// Receive goods: bumps inventory for each line (with WAC) and posts a balanced journal
    /// entry (Inventory Received [Debit] = Accounts Payable [Credit]).
    /// </summary>
    public async Task ReceivePoAsync(Guid tenantId, Guid id, Guid warehouseId, CancellationToken ct = default)
    {
        var po = await _orders.GetByIdAsync(id, tenantId, ct) ?? throw new KeyNotFoundException("PO not found.");
        po.Receive();
        await _orders.UpdateAsync(po, ct);

        decimal total = 0;
        foreach (var line in po.Lines)
        {
            await _inventory.ReceiveStockAsync(tenantId, line.ProductId, warehouseId, line.Quantity, line.UnitPrice, $"PO {po.PoNumber}", ct);
            total += line.Quantity * line.UnitPrice;
        }

        // Post a balanced journal entry representing the payable.
        var assetAccount = await EnsureAccountAsync(tenantId, "1400", "Inventory", AccountType.Asset, ct);
        var apAccount = await EnsureAccountAsync(tenantId, "2000", "Accounts Payable", AccountType.Liability, ct);
        await _finance.PostJournalEntryAsync(tenantId, $"PO-{po.PoNumber}",
            $"Goods received for {po.PoNumber}",
            new List<JournalLineDto>
            {
                new(assetAccount.Id, total, "Debit"),
                new(apAccount.Id, total, "Credit")
            }, po.OrderDate, po.CurrencyCode, po.ExchangeRate, ct);
    }

    public async Task<IReadOnlyList<PurchaseOrder>> ListByStatusAsync(Guid tenantId, PoStatus status, CancellationToken ct = default)
        => await _orders.GetByStatusAsync(tenantId, status, ct);

    public async Task<SupplierCategory> CreateSupplierCategoryAsync(Guid tenantId, string name, Guid? parentCategoryId = null, CancellationToken ct = default)
    {
        var category = new SupplierCategory(tenantId, name, null, parentCategoryId, 0);
        await _categories.AddAsync(category, ct);
        return category;
    }

    public async Task<SupplierCategory> UpdateSupplierCategoryAsync(Guid tenantId, Guid id, string name, Guid? parentCategoryId, CancellationToken ct = default)
    {
        var category = await _categories.GetByIdAsync(id, tenantId, ct)
            ?? throw new KeyNotFoundException("Supplier category not found for tenant.");
        category.Update(name, null, parentCategoryId, 0);
        await _categories.UpdateAsync(category, ct);
        return category;
    }

    public async Task<IReadOnlyList<SupplierCategory>> ListSupplierCategoriesAsync(Guid tenantId, CancellationToken ct = default)
        => await _categories.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<Supplier>> ListSuppliersAsync(Guid tenantId, CancellationToken ct = default)
        => await _suppliers.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<PurchaseOrder>> ListPurchaseOrdersAsync(Guid tenantId, CancellationToken ct = default)
        => await _orders.GetAllAsync(tenantId, ct);

    // Dashboard methods
    public async Task<ProcurementDashboardDto> GetDashboardAsync(Guid tenantId, CancellationToken ct = default)
    {
        var kpisTask = GetKpisAsync(tenantId, ct);
        var workQueueTask = GetWorkQueueAsync(tenantId, ct);
        var spendByCategoryTask = _orders.GetSpendByCategoryAsync(tenantId, ct);
        var monthlySpendTask = _orders.GetSpendByMonthAsync(tenantId, 12, ct);
        var topSuppliersTask = _suppliers.GetSupplierPerformanceAsync(tenantId, ct);
        var recentActivityTask = _orders.GetRecentActivityAsync(tenantId, 20, ct);

        await Task.WhenAll(kpisTask, workQueueTask, spendByCategoryTask, monthlySpendTask, topSuppliersTask, recentActivityTask);

        return new ProcurementDashboardDto(
            await kpisTask,
            await workQueueTask,
            MapSpendByCategory(await spendByCategoryTask),
            MapMonthlySpend(await monthlySpendTask),
            MapSupplierPerformance(await topSuppliersTask),
            MapRecentActivity(await recentActivityTask)
        );
    }

    private async Task<ProcurementKpisDto> GetKpisAsync(Guid tenantId, CancellationToken ct)
    {
        var draftPOs = await _orders.GetDraftPOsAsync(tenantId, ct);
        var approvedPOs = await _orders.GetApprovedNotReceivedAsync(tenantId, ct);
        var overdueReceipts = await _orders.GetOverdueReceiptsAsync(tenantId, ct);
        var committedSpend = await _orders.GetCommittedSpendAsync(tenantId, ct);
        var suppliers = await _suppliers.GetAllAsync(tenantId, ct);

        return new ProcurementKpisDto(
            draftPOs.Count,
            approvedPOs.Count,
            overdueReceipts.Count,
            committedSpend,
            suppliers.Count
        );
    }

    private async Task<IReadOnlyList<PoWorkQueueDto>> GetWorkQueueAsync(Guid tenantId, CancellationToken ct)
    {
        var result = new List<PoWorkQueueDto>();

        // Draft POs - awaiting approval
        var draftPOs = await _orders.GetDraftPOsAsync(tenantId, ct);
        result.AddRange(draftPOs.Select(p => new PoWorkQueueDto(
            p.PoId, p.PoNumber, p.SupplierName, PoStatus.Draft, p.OrderDate, null, 0,
            p.TotalAmount, p.CurrencyCode, false)));

        // Approved, not received
        var approvedPOs = await _orders.GetApprovedNotReceivedAsync(tenantId, ct);
        result.AddRange(approvedPOs.Select(p => new PoWorkQueueDto(
            p.PoId, p.PoNumber, p.SupplierName, PoStatus.Approved, p.OrderDate, p.ExpectedReceiptDate,
            p.DaysSinceApproved, p.TotalAmount, p.CurrencyCode, p.ExpectedReceiptDate.HasValue && p.ExpectedReceiptDate.Value < DateTime.UtcNow)));

        // Overdue receipts
        var overdueReceipts = await _orders.GetOverdueReceiptsAsync(tenantId, ct);
        result.AddRange(overdueReceipts.Select(p => new PoWorkQueueDto(
            p.PoId, p.PoNumber, p.SupplierName, PoStatus.Approved, p.OrderDate, p.ExpectedReceiptDate,
            p.DaysOverdue, p.TotalAmount, p.CurrencyCode, true)));

        return result.OrderBy(x => x.IsOverdue ? 0 : 1).ThenBy(x => x.OrderDate).ToList();
    }

    private IReadOnlyList<SpendByCategoryDto> MapSpendByCategory(IReadOnlyList<SpendByCategoryDtoInternal> items)
        => items.Select(s => new SpendByCategoryDto(s.CategoryName, s.TotalSpend, s.Percentage, s.POCount)).ToList();

    private IReadOnlyList<MonthlySpendDto> MapMonthlySpend(IReadOnlyList<SpendByMonthDtoInternal> items)
        => items.Select(s => new MonthlySpendDto($"{s.Year}-{s.Month:D2}", s.TotalSpend, s.POCount)).ToList();

    private IReadOnlyList<SupplierPerformanceDto> MapSupplierPerformance(IReadOnlyList<SupplierPerformanceDtoInternal> items)
        => items.Select(s => new SupplierPerformanceDto(
            s.SupplierId, s.SupplierName, s.CategoryName,
            s.OnTimeRate, s.AvgLeadTimeDays, s.DefectRate,
            s.TotalSpend, s.TotalPOs)).OrderByDescending(s => s.TotalSpend).Take(10).ToList();

    private IReadOnlyList<RecentPoActivityDto> MapRecentActivity(IReadOnlyList<RecentPoActivityDtoInternal> items)
        => items.Select(a => new RecentPoActivityDto(
            a.Type, a.PoNumber, a.Description, a.Date, a.Type, a.Amount)).ToList();

    private async Task<Account> EnsureAccountAsync(Guid tenantId, string code, string name, AccountType type, CancellationToken ct)
    {
        var existing = await _finance.ListAccountsAsync(tenantId, ct);
        var found = existing.FirstOrDefault(a => a.Code == code);
        if (found is not null) return found;
        return await _finance.CreateAccountAsync(tenantId, code, name, type, "USD", ct);
    }
}