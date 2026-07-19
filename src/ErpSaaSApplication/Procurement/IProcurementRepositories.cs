using ErpSaaSDomain.Common;
using ErpSaaSDomain.Procurement;

namespace ErpSaaSApplication.Procurement;

public interface ISupplierRepository : IRepository<Supplier> { }
public interface IPurchaseOrderRepository : IRepository<PurchaseOrder>
{
    Task<IReadOnlyList<PurchaseOrder>> GetByStatusAsync(Guid tenantId, PoStatus status, CancellationToken ct = default);
}
