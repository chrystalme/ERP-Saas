using ErpSaaSDomain.Common;

namespace ErpSaaSDomain.Inventory;

public class Product : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string Sku { get; internal set; }
    public string Name { get; internal set; }
    public string? Description { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Product() { }

    public Product(Guid tenantId, string sku, string name, string? description = null)
    {
        TenantId = tenantId;
        Sku = sku;
        Name = name;
        Description = description;
        CreatedAt = DateTime.UtcNow;
    }

    public void Update(string name, string? description)
    {
        Name = name;
        Description = description;
        UpdatedAt = DateTime.UtcNow;
    }
}

public class Warehouse : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string Code { get; internal set; }
    public string Name { get; internal set; }
    public string? Location { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Warehouse() { }

    public Warehouse(Guid tenantId, string code, string name, string? location = null)
    {
        TenantId = tenantId;
        Code = code;
        Name = name;
        Location = location;
        CreatedAt = DateTime.UtcNow;
    }
}

/// <summary>
/// Current on-hand quantity of a product in a warehouse.
/// </summary>
public class StockLevel : Entity, ITenantScoped
{
    public Guid TenantId { get; internal set; }
    public Guid ProductId { get; internal set; }
    public Guid WarehouseId { get; internal set; }
    public int Quantity { get; internal set; }

    internal StockLevel() { }

    public StockLevel(Guid tenantId, Guid productId, Guid warehouseId, int quantity = 0)
    {
        TenantId = tenantId;
        ProductId = productId;
        WarehouseId = warehouseId;
        Quantity = quantity;
    }

    public void Adjust(int delta)
    {
        var next = Quantity + delta;
        if (next < 0)
            throw new InvalidOperationException(
                $"Stock cannot go negative. Current {Quantity}, attempted delta {delta}.");
        Quantity = next;
    }
}

/// <summary>
/// Immutable audit record of every stock movement.
/// </summary>
public class StockMovement : Entity, ITenantScoped
{
    public Guid TenantId { get; internal set; }
    public Guid ProductId { get; internal set; }
    public Guid? FromWarehouseId { get; internal set; }
    public Guid? ToWarehouseId { get; internal set; }
    public int Quantity { get; internal set; }
    public MovementType Type { get; internal set; }
    public string? Reference { get; internal set; }
    public DateTime OccurredOn { get; internal set; }

    internal StockMovement() { }

    public StockMovement(Guid tenantId, Guid productId, int quantity, MovementType type,
        Guid? fromWarehouseId = null, Guid? toWarehouseId = null, string? reference = null)
    {
        TenantId = tenantId;
        ProductId = productId;
        Quantity = quantity;
        Type = type;
        FromWarehouseId = fromWarehouseId;
        ToWarehouseId = toWarehouseId;
        Reference = reference;
        OccurredOn = DateTime.UtcNow;
    }
}

public enum MovementType { Receive = 0, Issue = 1, Transfer = 2, Adjustment = 3 }
