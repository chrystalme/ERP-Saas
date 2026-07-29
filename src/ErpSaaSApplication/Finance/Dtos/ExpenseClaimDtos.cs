namespace ErpSaaSApplication.Finance.Dtos;

public record ExpenseClaimDto(
    Guid Id,
    string ClaimNumber,
    Guid EmployeeId,
    string EmployeeName,
    DateTime ClaimDate,
    string Description,
    decimal TotalAmount,
    string CurrencyCode,
    decimal ExchangeRate,
    string Status,
    Guid? ApprovedById,
    string? ApprovedByName,
    DateTime? ApprovedAt,
    string? RejectionReason,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    List<ExpenseClaimLineDto> Lines
);

public record ExpenseClaimLineDto(
    Guid Id,
    Guid ExpenseAccountId,
    string ExpenseAccountCode,
    string ExpenseAccountName,
    DateTime ExpenseDate,
    string Description,
    decimal Amount,
    string CurrencyCode,
    decimal ExchangeRate,
    decimal AmountBaseCurrency,
    string? ReceiptReference
);

public record CreateExpenseClaimDto(
    Guid EmployeeId,
    DateTime ClaimDate,
    string Description,
    string CurrencyCode,
    decimal ExchangeRate
);

public record AddExpenseClaimLineDto(
    Guid ExpenseAccountId,
    DateTime ExpenseDate,
    string Description,
    decimal Amount,
    string CurrencyCode,
    decimal ExchangeRate,
    string? ReceiptReference
);

public record RejectExpenseClaimDto(
    string Reason
);

public record AskForDetailsDto(
    string DetailsRequest
);

public record UpdateExpenseClaimDto(
    Guid EmployeeId,
    DateTime ClaimDate,
    string Description,
    string CurrencyCode,
    decimal ExchangeRate
);

public record ExpenseClaimSummaryDto(
    int TotalClaims,
    int PendingApproval,
    decimal TotalPendingAmount,
    decimal TotalApprovedAmount,
    decimal TotalPaidAmount
);