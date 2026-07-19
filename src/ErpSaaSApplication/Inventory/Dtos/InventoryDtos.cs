namespace ErpSaaSApplication.Inventory.Dtos;

public record ProductDto(Guid Id, string Sku, string Name, string? Description);
public record CreateProductDto(string Sku, string Name, string? Description);
public record WarehouseDto(Guid Id, string Code, string Name, string? Location);
public record CreateWarehouseDto(string Code, string Name, string? Location);
public record StockLevelDto(Guid ProductId, Guid WarehouseId, int Quantity);
public record StockAdjustmentDto(Guid ProductId, Guid WarehouseId, int Delta, string? Reference);
public record StockMovementDto(Guid Id, Guid ProductId, int Quantity, string Type, Guid? FromWarehouseId, Guid? ToWarehouseId, string? Reference);
