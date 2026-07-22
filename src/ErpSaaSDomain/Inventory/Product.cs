using ErpSaaSDomain.Common;

namespace ErpSaaSDomain.Inventory;

public class Product : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string Sku { get; internal set; }
    public string Name { get; internal set; }
    public string? Description { get; internal set; }
    public string UnitOfMeasure { get; internal set; }
    public int? DefaultReorderPoint { get; internal set; }
    public int? DefaultMaxLevel { get; internal set; }
    public decimal? StandardCost { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Product() { }

    public Product(Guid tenantId, string sku, string name, string? description = null, string unitOfMeasure = "EA", int? defaultReorderPoint = null, int? defaultMaxLevel = null, decimal? standardCost = null)
    {
        TenantId = tenantId;
        Sku = sku;
        Name = name;
        Description = description;
        UnitOfMeasure = unitOfMeasure;
        DefaultReorderPoint = defaultReorderPoint;
        DefaultMaxLevel = defaultMaxLevel;
        StandardCost = standardCost;
        CreatedAt = DateTime.UtcNow;
    }

    public void Update(string name, string? description, string? unitOfMeasure = null, int? defaultReorderPoint = null, int? defaultMaxLevel = null, decimal? standardCost = null)
    {
        Name = name;
        Description = description;
        if (unitOfMeasure != null) UnitOfMeasure = unitOfMeasure;
        DefaultReorderPoint = defaultReorderPoint;
        DefaultMaxLevel = defaultMaxLevel;
        StandardCost = standardCost;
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
    public int? ReorderPoint { get; internal set; }
    public int? MaxLevel { get; internal set; }
    public decimal AverageCost { get; internal set; }

    internal StockLevel() { }

    public StockLevel(Guid tenantId, Guid productId, Guid warehouseId, int quantity = 0, int? reorderPoint = null, int? maxLevel = null, decimal averageCost = 0)
    {
        TenantId = tenantId;
        ProductId = productId;
        WarehouseId = warehouseId;
        Quantity = quantity;
        ReorderPoint = reorderPoint;
        MaxLevel = maxLevel;
        AverageCost = averageCost;
    }

    public void Adjust(int delta)
    {
        var next = Quantity + delta;
        if (next < 0)
            throw new InvalidOperationException(
                $"Stock cannot go negative. Current {Quantity}, attempted delta {delta}.");
        Quantity = next;
    }

    public void UpdateReorderParameters(int? reorderPoint, int? maxLevel)
    {
        ReorderPoint = reorderPoint;
        MaxLevel = maxLevel;
    }

    /// <summary>
    /// Recalculates moving average cost after a receipt.
    /// </summary>
    public void ReceiveStock(int quantity, decimal unitCost)
    {
        if (quantity <= 0) throw new ArgumentOutOfRangeException(nameof(quantity), "Quantity must be positive.");
        if (unitCost < 0) throw new ArgumentOutOfRangeException(nameof(unitCost), "Unit cost cannot be negative.");

        var totalValue = (Quantity * AverageCost) + (quantity * unitCost);
        Quantity += quantity;
        AverageCost = Quantity > 0 ? totalValue / Quantity : 0;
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
