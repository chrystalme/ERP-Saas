using ErpSaaSDomain.Common;
using ErpSaaSDomain.Procurement;

namespace ErpSaaSApplication.Procurement;

public interface ISupplierRepository : IRepository<Supplier>
{
    Task<IReadOnlyList<Supplier>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Procurement.Dtos.SupplierPerformanceDtoInternal>> GetSupplierPerformanceAsync(Guid tenantId, CancellationToken ct = default);
}

public interface IPurchaseOrderRepository : IRepository<PurchaseOrder>
{
    Task<IReadOnlyList<PurchaseOrder>> GetByStatusAsync(Guid tenantId, PoStatus status, CancellationToken ct = default);
    Task<IReadOnlyList<PurchaseOrder>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Procurement.Dtos.DraftPoDto>> GetDraftPOsAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Procurement.Dtos.ApprovedNotReceivedDto>> GetApprovedNotReceivedAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Procurement.Dtos.OverdueReceiptDto>> GetOverdueReceiptsAsync(Guid tenantId, CancellationToken ct = default);
    Task<decimal> GetCommittedSpendAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Procurement.Dtos.SpendByCategoryDtoInternal>> GetSpendByCategoryAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Procurement.Dtos.SpendByMonthDtoInternal>> GetSpendByMonthAsync(Guid tenantId, int months, CancellationToken ct = default);
    Task<IReadOnlyList<Procurement.Dtos.RecentPoActivityDtoInternal>> GetRecentActivityAsync(Guid tenantId, int limit, CancellationToken ct = default);
}

public interface ISupplierCategoryRepository : IRepository<SupplierCategory>
{
    Task<IReadOnlyList<SupplierCategory>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<SupplierCategory?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default);
    Task<SupplierCategory> CreateAsync(Guid tenantId, string name, Guid? parentCategoryId, CancellationToken ct = default);
    Task<SupplierCategory> UpdateAsync(Guid tenantId, Guid id, string name, Guid? parentCategoryId, CancellationToken ct = default);
}