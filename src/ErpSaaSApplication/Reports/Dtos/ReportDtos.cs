namespace ErpSaaSApplication.Reports.Dtos;

public record TrialBalanceRow(string AccountCode, string AccountName, string AccountType, decimal DebitTotal, decimal CreditTotal, decimal Balance);

public record TrialBalanceDto(IReadOnlyList<TrialBalanceRow> Rows, decimal TotalDebits, decimal TotalCredits);

public record BalanceSheetLineItem(string AccountCode, string AccountName, decimal Balance);

public record BalanceSheetDto(
    IReadOnlyList<BalanceSheetLineItem> Assets,
    IReadOnlyList<BalanceSheetLineItem> Liabilities,
    IReadOnlyList<BalanceSheetLineItem> Equity,
    decimal TotalAssets,
    decimal TotalLiabilities,
    decimal TotalEquity
);

public record IncomeStatementLineItem(string AccountCode, string AccountName, decimal Amount);

public record IncomeStatementDto(
    IReadOnlyList<IncomeStatementLineItem> Revenue,
    IReadOnlyList<IncomeStatementLineItem> Expenses,
    decimal TotalRevenue,
    decimal TotalExpenses,
    decimal NetIncome
);

public record StockMovementReportRow(
    Guid Id,
    Guid ProductId,
    string ProductName,
    string ProductSku,
    Guid? FromWarehouseId,
    string? FromWarehouseName,
    Guid? ToWarehouseId,
    string? ToWarehouseName,
    int Quantity,
    string Type,
    string? Reference,
    DateTime OccurredOn
);
