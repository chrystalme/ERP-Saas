namespace ErpSaaSApplication.Procurement.Dtos;

public record SupplierDto(Guid Id, string Name, string? ContactEmail);
public record CreateSupplierDto(string Name, string? ContactEmail);
public record PoLineDto(Guid ProductId, int Quantity, decimal UnitPrice);
public record CreatePoDto(string PoNumber, Guid SupplierId, List<PoLineDto> Lines);
public record PurchaseOrderDto(Guid Id, string PoNumber, Guid SupplierId, string Status, decimal Total);
