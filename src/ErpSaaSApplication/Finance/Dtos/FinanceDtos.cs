namespace ErpSaaSApplication.Finance.Dtos;

public record AccountDto(Guid Id, string Code, string Name, string Type, string CurrencyCode);
public record CreateAccountDto(string Code, string Name, string Type, string CurrencyCode = "USD");
public record JournalLineDto(Guid AccountId, decimal Amount, string Side);
public record CreateJournalEntryDto(string Reference, string Description, List<JournalLineDto> Lines, string CurrencyCode = "USD", decimal ExchangeRate = 1.0m);
public record JournalEntryDto(Guid Id, string Reference, string Description, string Status, decimal TotalDebits, decimal TotalCredits, string CurrencyCode, decimal ExchangeRate);
public record InvoiceDto(Guid Id, string InvoiceNumber, decimal Amount, string Status, string CurrencyCode, decimal ExchangeRate, decimal AmountBaseCurrency);
public record CreateInvoiceDto(string InvoiceNumber, decimal Amount, Guid? PartyId, string CurrencyCode = "USD", decimal ExchangeRate = 1.0m);

public record TrialBalanceDto(Guid AccountId, string AccountCode, string AccountName, string AccountType, decimal DebitBalance, decimal CreditBalance, decimal NetBalance);

public record FinanceDashboardDto(
    FinanceKpisDto Kpis,
    IReadOnlyList<MonthlyPnLDto> MonthlyPnL,
    IReadOnlyList<ExpenseBreakdownDto> ExpenseBreakdown,
    IReadOnlyList<AgedPayablesDto> AgedPayables,
    IReadOnlyList<AgedReceivablesDto> AgedReceivables,
    IReadOnlyList<OverdueInvoiceDto> OverdueInvoices,
    IReadOnlyList<PendingApprovalDto> PendingApprovals
);

public record FinanceKpisDto(
    decimal CashPosition,
    decimal TotalReceivables,
    decimal TotalPayables,
    decimal PnlYtd,
    int DraftJournalCount,
    int UnpaidInvoiceCount
);

public record MonthlyPnLDto(string Period, decimal Revenue, decimal Expense, decimal NetIncome);

public record ExpenseBreakdownDto(string AccountCode, string AccountName, decimal Amount, decimal Percentage);

public record AgedPayablesDto(string Bucket, decimal Amount, int InvoiceCount);
public record AgedReceivablesDto(string Bucket, decimal Amount, int InvoiceCount);

public record OverdueInvoiceDto(Guid Id, string InvoiceNumber, DateTime IssuedOn, DateTime DueDate, int DaysOverdue, decimal Amount, decimal AmountBaseCurrency, string CurrencyCode, string PartyName);

public record PendingApprovalDto(string Type, Guid Id, string Reference, string Description, DateTime CreatedAt, decimal Amount, string CurrencyCode);

// Internal DTOs for repository results
public record AccountBalanceDto(Guid AccountId, string AccountCode, string AccountName, string AccountType, decimal Balance);
public record TopExpenseAccountDto(Guid AccountId, string AccountCode, string AccountName, decimal TotalAmount, int TransactionCount);
public record MonthlyPnLDtoInternal(int Year, int Month, decimal Revenue, decimal Expense, decimal NetProfit);
public record AgedPayableDto(Guid InvoiceId, string InvoiceNumber, string SupplierName, DateTime DueDate, decimal Amount, decimal AmountBaseCurrency, int DaysOverdue, string Bucket);
public record AgedReceivableDto(Guid InvoiceId, string InvoiceNumber, string CustomerName, DateTime DueDate, decimal Amount, decimal AmountBaseCurrency, int DaysOverdue, string Bucket);