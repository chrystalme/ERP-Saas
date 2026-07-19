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
    private readonly InventoryService _inventory;
    private readonly FinanceService _finance;

    public ProcurementService(ISupplierRepository suppliers, IPurchaseOrderRepository orders,
        InventoryService inventory, FinanceService finance)
    {
        _suppliers = suppliers;
        _orders = orders;
        _inventory = inventory;
        _finance = finance;
    }

    public async Task<Supplier> CreateSupplierAsync(Guid tenantId, string name, string? contactEmail = null, CancellationToken ct = default)
    {
        var s = new Supplier(tenantId, name, contactEmail);
        await _suppliers.AddAsync(s, ct);
        return s;
    }

    public async Task<PurchaseOrder> CreatePoAsync(Guid tenantId, string poNumber, Guid supplierId, IEnumerable<PoLineDto> lines, CancellationToken ct = default)
    {
        if (await _suppliers.GetByIdAsync(supplierId, tenantId, ct) is null)
            throw new KeyNotFoundException("Supplier not found for tenant.");
        var po = new PurchaseOrder(tenantId, poNumber, supplierId);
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

    /// <summary>
    /// Receive goods: bumps inventory for each line and posts a balanced journal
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
            await _inventory.ReceiveStockAsync(tenantId, line.ProductId, warehouseId, line.Quantity, $"PO {po.PoNumber}", ct);
            total += line.Quantity * line.UnitPrice;
        }

        // Post a balanced journal entry representing the payable.
        var assetAccount = await EnsureAccountAsync(tenantId, "1400", "Inventory", AccountType.Asset, ct);
        var apAccount = await EnsureAccountAsync(tenantId, "2000", "Accounts Payable", AccountType.Liability, ct);
        await _finance.PostJournalEntryAsync(tenantId, $"PO-{po.PoNumber}",
            $"Goods received for {po.PoNumber}",
            new List<ErpSaaSApplication.Finance.Dtos.JournalLineDto>
            {
                new(assetAccount.Id, total, "Debit"),
                new(apAccount.Id, total, "Credit")
            }, po.OrderDate, ct);
    }

    public async Task<IReadOnlyList<PurchaseOrder>> ListByStatusAsync(Guid tenantId, PoStatus status, CancellationToken ct = default)
        => await _orders.GetByStatusAsync(tenantId, status, ct);

    public async Task<IReadOnlyList<Supplier>> ListSuppliersAsync(Guid tenantId, CancellationToken ct = default)
        => await _suppliers.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<PurchaseOrder>> ListPurchaseOrdersAsync(Guid tenantId, CancellationToken ct = default)
        => await _orders.GetAllAsync(tenantId, ct);

    private async Task<ErpSaaSDomain.Finance.Account> EnsureAccountAsync(Guid tenantId, string code, string name, AccountType type, CancellationToken ct)
    {
        // FinanceService exposes accounts via ListAccountsAsync; create if absent.
        var existing = await _finance.ListAccountsAsync(tenantId, ct);
        var found = existing.FirstOrDefault(a => a.Code == code);
        if (found is not null) return found;
        return await _finance.CreateAccountAsync(tenantId, code, name, type, ct);
    }
}
