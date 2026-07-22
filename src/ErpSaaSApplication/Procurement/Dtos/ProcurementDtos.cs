using ErpSaaSDomain.Procurement;

namespace ErpSaaSApplication.Procurement.Dtos;

public record SupplierCategoryDto(Guid Id, string Name, string? Description, Guid? ParentCategoryId, int DisplayOrder);
public record CreateSupplierCategoryDto(string Name, string? Description, Guid? ParentCategoryId, int DisplayOrder);
public record UpdateSupplierCategoryDto(string Name, string? Description, Guid? ParentCategoryId, int DisplayOrder);

public record SupplierDto(Guid Id, string Name, string? ContactEmail, Guid? CategoryId, string? CategoryName);
public record CreateSupplierDto(string Name, string? ContactEmail, Guid? CategoryId);
public record UpdateSupplierDto(string Name, string? ContactEmail, Guid? CategoryId);

public record PoLineDto(Guid ProductId, int Quantity, decimal UnitPrice);
public record CreatePoDto(string PoNumber, Guid SupplierId, List<PoLineDto> Lines, string CurrencyCode = "USD", decimal ExchangeRate = 1.0m);
public record UpdatePoDto(string PoNumber, Guid SupplierId, List<PoLineDto> Lines);
public record PurchaseOrderDto(Guid Id, string PoNumber, Guid SupplierId, string SupplierName, string Status, DateTime OrderDate, DateTime? ExpectedReceiptDate, decimal Total, string CurrencyCode, decimal ExchangeRate, decimal TotalBaseCurrency);
public record PurchaseOrderLineDto(Guid Id, Guid ProductId, string ProductSku, string ProductName, int Quantity, decimal UnitPrice);

public record ReceivePoDto(Guid WarehouseId, DateTime? ReceiptDate = null);

public record SetExpectedDateDto(DateTime ExpectedReceiptDate);

public record ProcurementDashboardDto(
    ProcurementKpisDto Kpis,
    IReadOnlyList<PoWorkQueueDto> WorkQueue,
    IReadOnlyList<SpendByCategoryDto> SpendByCategory,
    IReadOnlyList<MonthlySpendDto> MonthlySpend,
    IReadOnlyList<SupplierPerformanceDto> TopSuppliers,
    IReadOnlyList<RecentPoActivityDto> RecentActivity
);

public record ProcurementKpisDto(
    int DraftPoCount,
    int ApprovedPoCount,
    int OverdueReceiptCount,
    decimal CommittedSpend,
    int SupplierCount
);

public record PoWorkQueueDto(
    Guid Id,
    string PoNumber,
    string SupplierName,
    PoStatus Status,
    DateTime OrderDate,
    DateTime? ExpectedReceiptDate,
    int DaysOverdue,
    decimal Total,
    string CurrencyCode,
    bool IsOverdue
);

public record SpendByCategoryDto(string CategoryName, decimal Amount, decimal Percentage, int PoCount);

public record MonthlySpendDto(string Period, decimal Amount, int PoCount);

public record SupplierPerformanceDto(
    Guid SupplierId,
    string SupplierName,
    string CategoryName,
    decimal OnTimeRate,
    decimal AvgLeadTimeDays,
    decimal DefectRate,
    decimal TotalSpend,
    int PoCount
);

public record RecentPoActivityDto(string Type, string PoNumber, string SupplierName, DateTime Date, string Status, decimal Amount);

// Internal DTOs for repository results
public record DraftPoDto(Guid PoId, string PoNumber, string SupplierName, DateTime OrderDate, decimal TotalAmount, string CurrencyCode, int LineCount);
public record ApprovedNotReceivedDto(Guid PoId, string PoNumber, string SupplierName, DateTime OrderDate, DateTime? ExpectedReceiptDate, decimal TotalAmount, string CurrencyCode, int DaysSinceApproved);
public record OverdueReceiptDto(Guid PoId, string PoNumber, string SupplierName, DateTime OrderDate, DateTime ExpectedReceiptDate, int DaysOverdue, decimal TotalAmount, string CurrencyCode);
public record SpendByCategoryDtoInternal(Guid CategoryId, string CategoryName, decimal TotalSpend, int POCount, decimal Percentage);
public record SpendByMonthDtoInternal(int Year, int Month, decimal TotalSpend, int POCount);
public record RecentPoActivityDtoInternal(Guid PoId, string PoNumber, string Type, DateTime Date, string Description, decimal Amount, string CurrencyCode);
public record SupplierPerformanceDtoInternal(Guid SupplierId, string SupplierName, Guid? CategoryId, string CategoryName, int TotalPOs, int OnTimeReceipts, int LateReceipts, decimal OnTimeRate, decimal AvgLeadTimeDays, decimal TotalSpend, decimal DefectRate);