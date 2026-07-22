using ErpSaaSDomain.Common;
using ErpSaaSDomain.Finance;
using ErpSaaSApplication.Finance.Dtos;

namespace ErpSaaSApplication.Finance;

public interface IAccountRepository : IRepository<Account>
{
    Task<Account?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default);
    Task<IReadOnlyList<Account>> GetByTypeAsync(Guid tenantId, AccountType type, CancellationToken ct = default);
    Task<IReadOnlyList<TrialBalanceDto>> GetTrialBalanceAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default);
    Task<decimal> GetCashPositionAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<AccountBalanceDto>> GetAccountBalancesAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default);
}

public interface IJournalEntryRepository : IRepository<JournalEntry>
{
    Task<IReadOnlyList<JournalEntry>> GetPostedAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<JournalEntry>> GetDraftsAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, DateTime fromDate, DateTime toDate, CancellationToken ct = default);
    Task<IReadOnlyList<TopExpenseAccountDto>> GetTopExpenseAccountsAsync(Guid tenantId, int limit, DateTime? fromDate = null, DateTime? toDate = null, CancellationToken ct = default);
}

public interface IInvoiceRepository : IRepository<Invoice>
{
    Task<IReadOnlyList<Invoice>> GetByStatusAsync(Guid tenantId, InvoiceStatus status, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> GetOverdueAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> GetByDateRangeAsync(Guid tenantId, DateTime from, DateTime to, CancellationToken ct = default);
    Task<IReadOnlyList<AgedPayableDto>> GetAgedPayablesAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<AgedReceivableDto>> GetAgedReceivablesAsync(Guid tenantId, CancellationToken ct = default);
}

public record MonthlyAggregate(int Year, int Month, decimal Revenue, decimal Expense);