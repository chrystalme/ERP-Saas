using ErpSaaSDomain.Common;

namespace ErpSaaSDomain.Procurement;

public class SupplierCategory : Entity, ITenantScoped
{
    public Guid TenantId { get; internal set; }
    public string Name { get; internal set; }
    public string? Description { get; internal set; }
    public Guid? ParentCategoryId { get; internal set; }
    public int DisplayOrder { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal SupplierCategory() { }

    public SupplierCategory(Guid tenantId, string name, string? description = null, Guid? parentCategoryId = null, int displayOrder = 0)
    {
        TenantId = tenantId;
        Name = name;
        Description = description;
        ParentCategoryId = parentCategoryId;
        DisplayOrder = displayOrder;
        CreatedAt = DateTime.UtcNow;
    }

    public void Update(string name, string? description, Guid? parentCategoryId, int displayOrder)
    {
        Name = name;
        Description = description;
        ParentCategoryId = parentCategoryId;
        DisplayOrder = displayOrder;
        UpdatedAt = DateTime.UtcNow;
    }
}

public class Supplier : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string Name { get; internal set; }
    public string? ContactEmail { get; internal set; }
    public Guid? CategoryId { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Supplier() { }

    public Supplier(Guid tenantId, string name, string? contactEmail = null, Guid? categoryId = null)
    {
        TenantId = tenantId;
        Name = name;
        ContactEmail = contactEmail;
        CategoryId = categoryId;
        CreatedAt = DateTime.UtcNow;
    }

    public void Update(string name, string? contactEmail, Guid? categoryId = null)
    {
        Name = name;
        ContactEmail = contactEmail;
        CategoryId = categoryId;
        UpdatedAt = DateTime.UtcNow;
    }
}

/// <summary>
/// Purchase order and its lines. Lifecycle: Draft -> Approved -> Received (or Cancelled).
/// </summary>
public class PurchaseOrder : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string PoNumber { get; internal set; }
    public Guid SupplierId { get; internal set; }
    public PoStatus Status { get; internal set; }
    public DateTime OrderDate { get; internal set; }
    public DateTime? ExpectedReceiptDate { get; internal set; }
    public string CurrencyCode { get; internal set; }
    public decimal ExchangeRate { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }
    public IReadOnlyList<PurchaseOrderLine> Lines => _lines.AsReadOnly();

    private readonly List<PurchaseOrderLine> _lines = new();

    internal PurchaseOrder() { }

    public PurchaseOrder(Guid tenantId, string poNumber, Guid supplierId, string currencyCode = "USD", decimal exchangeRate = 1.0m)
    {
        TenantId = tenantId;
        PoNumber = poNumber;
        SupplierId = supplierId;
        OrderDate = DateTime.UtcNow;
        ExpectedReceiptDate = null;
        CurrencyCode = currencyCode;
        ExchangeRate = exchangeRate;
        Status = PoStatus.Draft;
        CreatedAt = DateTime.UtcNow;
    }

    public void AddLine(Guid productId, int quantity, decimal unitPrice)
    {
        if (Status != PoStatus.Draft)
            throw new InvalidOperationException("Can only add lines while the PO is in Draft.");
        _lines.Add(new PurchaseOrderLine(Id, productId, quantity, unitPrice));
        UpdatedAt = DateTime.UtcNow;
    }

    /// <summary>Hydration path used by the persistence layer to re-attach lines on load.</summary>
    internal void HydrateLine(Guid productId, int quantity, decimal unitPrice)
        => _lines.Add(new PurchaseOrderLine(Id, productId, quantity, unitPrice));

    public void Approve()
    {
        if (Status != PoStatus.Draft)
            throw new InvalidOperationException("Only a Draft PO can be approved.");
        if (!_lines.Any())
            throw new InvalidOperationException("Cannot approve a PO with no lines.");
        Status = PoStatus.Approved;
        UpdatedAt = DateTime.UtcNow;
    }

    public void SetExpectedReceiptDate(DateTime expectedDate)
    {
        ExpectedReceiptDate = expectedDate;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Receive()
    {
        if (Status != PoStatus.Approved)
            throw new InvalidOperationException("Only an Approved PO can be received.");
        Status = PoStatus.Received;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Cancel()
    {
        if (Status == PoStatus.Received)
            throw new InvalidOperationException("Cannot cancel a received PO.");
        Status = PoStatus.Cancelled;
        UpdatedAt = DateTime.UtcNow;
    }

    public decimal Total => _lines.Sum(l => l.Quantity * l.UnitPrice);
    public decimal TotalBaseCurrency => Total * ExchangeRate;
}

public class PurchaseOrderLine : Entity
{
    public Guid PurchaseOrderId { get; internal set; }
    public Guid ProductId { get; internal set; }
    public int Quantity { get; internal set; }
    public decimal UnitPrice { get; internal set; }

    internal PurchaseOrderLine() { }

    public PurchaseOrderLine(Guid purchaseOrderId, Guid productId, int quantity, decimal unitPrice)
    {
        PurchaseOrderId = purchaseOrderId;
        ProductId = productId;
        Quantity = quantity;
        UnitPrice = unitPrice;
    }
}

public enum PoStatus { Draft = 0, Approved = 1, Received = 2, Cancelled = 3 }
