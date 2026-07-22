namespace ErpSaaSApplication.Inventory.Dtos;

public record ProductDto(Guid Id, string Sku, string Name, string? Description, string UnitOfMeasure, int? DefaultReorderPoint, int? DefaultMaxLevel);
public record CreateProductDto(string Sku, string Name, string? Description, string UnitOfMeasure = "EA", int? DefaultReorderPoint = null, int? DefaultMaxLevel = null);
public record UpdateProductDto(string Name, string? Description, string? UnitOfMeasure, int? DefaultReorderPoint, int? DefaultMaxLevel);

public record WarehouseDto(Guid Id, string Code, string Name, string? Location);
public record CreateWarehouseDto(string Code, string Name, string? Location);

public record StockLevelDto(Guid ProductId, Guid WarehouseId, int Quantity, int? ReorderPoint, int? MaxLevel, decimal AverageCost, decimal TotalValue);
public record StockLevelDetailDto(Guid ProductId, string ProductSku, string ProductName, string UnitOfMeasure, Guid WarehouseId, string WarehouseCode, string WarehouseName, int Quantity, int? ReorderPoint, int? MaxLevel, decimal AverageCost, decimal TotalValue, string Status);

public record StockAdjustmentDto(Guid ProductId, Guid WarehouseId, int Delta, string? Reference);
public record ReceiveStockDto(Guid ProductId, Guid WarehouseId, int Quantity, decimal UnitCost, string? Reference);
public record TransferStockDto(Guid ProductId, Guid FromWarehouseId, Guid ToWarehouseId, int Quantity, string? Reference);
public record UpdateReorderParamsDto(Guid ProductId, Guid WarehouseId, int? ReorderPoint, int? MaxLevel);

public record StockMovementDto(Guid Id, Guid ProductId, string ProductSku, string ProductName, int Quantity, string Type, Guid? FromWarehouseId, string? FromWarehouseCode, Guid? ToWarehouseId, string? ToWarehouseCode, string? Reference, DateTime OccurredOn);

// Dashboard DTOs
public record InventoryDashboardDto(
    InventoryKpisDto Kpis,
    IReadOnlyList<StockValuationByWarehouseDto> ValuationByWarehouse,
    IReadOnlyList<StockTurnoverDto> TurnoverTrend,
    IReadOnlyList<StockLevelDetailDto> LowStockItems,
    IReadOnlyList<StockLevelDetailDto> OutOfStockItems,
    IReadOnlyList<StockLevelDetailDto> SlowMovingItems,
    IReadOnlyList<StockMovementDto> RecentMovements,
    IReadOnlyList<ReorderRecommendationDto> ReorderRecommendations
);

public record InventoryKpisDto(
    int TotalSkus,
    int TotalWarehouses,
    decimal TotalStockValue,
    int LowStockCount,
    int OutOfStockCount,
    int SlowMovingCount
);

public record StockValuationByWarehouseDto(Guid WarehouseId, string WarehouseCode, string WarehouseName, decimal TotalValue, int UniqueSkus);

public record StockTurnoverDto(string Period, int MovementsIn, int MovementsOut, decimal TurnoverRatio);

public record ReorderRecommendationDto(Guid ProductId, string ProductSku, string ProductName, string UnitOfMeasure, Guid WarehouseId, string WarehouseCode, int CurrentQty, int ReorderPoint, int MaxLevel, int RecommendedQty, decimal EstimatedCost);