using ErpSaaSDomain.Common;
using ErpSaaSDomain.Finance;

namespace ErpSaaSApplication.Finance;

public interface IAccountRepository : IRepository<Account>
{
    Task<Account?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default);
}

public interface IJournalEntryRepository : IRepository<JournalEntry>
{
    Task<IReadOnlyList<JournalEntry>> GetPostedAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default);
}

public interface IInvoiceRepository : IRepository<Invoice>
{
    Task<IReadOnlyList<Invoice>> GetByStatusAsync(Guid tenantId, InvoiceStatus status, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
}

public record MonthlyAggregate(int Year, int Month, decimal Revenue, decimal Expense);
