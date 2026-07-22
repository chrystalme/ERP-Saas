using ErpSaaSDomain.Common;
using ErpSaaSDomain.Finance;

namespace ErpSaaSApplication.Finance;

public interface IAccountRepository : IRepository<Account>
{
    Task<Account?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default);
    Task<IReadOnlyList<Account>> GetByTypeAsync(Guid tenantId, AccountType type, CancellationToken ct = default);
    Task<IReadOnlyList<Finance.Dtos.TrialBalanceDto>> GetTrialBalanceAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default);
    Task<decimal> GetCashPositionAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Finance.Dtos.AccountBalanceDto>> GetAccountBalancesAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default);
}

public interface IJournalEntryRepository : IRepository<JournalEntry>
{
    Task<IReadOnlyList<JournalEntry>> GetPostedAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<JournalEntry>> GetDraftsAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Finance.MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Finance.MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, DateTime fromDate, DateTime toDate, CancellationToken ct = default);
    Task<IReadOnlyList<Finance.Dtos.TopExpenseAccountDto>> GetTopExpenseAccountsAsync(Guid tenantId, int limit, DateTime? fromDate = null, DateTime? toDate = null, CancellationToken ct = default);
}

public interface IInvoiceRepository : IRepository<Invoice>
{
    Task<IReadOnlyList<Invoice>> GetByStatusAsync(Guid tenantId, InvoiceStatus status, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> GetOverdueAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Invoice>> GetByDateRangeAsync(Guid tenantId, DateTime from, DateTime to, CancellationToken ct = default);
    Task<IReadOnlyList<Finance.Dtos.AgedPayableDto>> GetAgedPayablesAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<Finance.Dtos.AgedReceivableDto>> GetAgedReceivablesAsync(Guid tenantId, CancellationToken ct = default);
}

public record MonthlyAggregate(int Year, int Month, decimal Revenue, decimal Expense);

public record TrialBalanceDto(Guid AccountId, string AccountCode, string AccountName, string AccountType, decimal DebitBalance, decimal CreditBalance, decimal NetBalance);

public record AccountBalanceDto(Guid AccountId, string AccountCode, string AccountName, string AccountType, decimal Balance);

public record TopExpenseAccountDto(Guid AccountId, string AccountCode, string AccountName, decimal TotalAmount, int TransactionCount);

public record MonthlyPnLDto(string Period, decimal Revenue, decimal Expense, decimal NetIncome);

public record AgedPayableDto(Guid InvoiceId, string InvoiceNumber, string SupplierName, DateTime DueDate, decimal Amount, decimal AmountBaseCurrency, int DaysOverdue, string Bucket);

public record AgedReceivableDto(Guid InvoiceId, string InvoiceNumber, string CustomerName, DateTime DueDate, decimal Amount, decimal AmountBaseCurrency, int DaysOverdue, string Bucket);