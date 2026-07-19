using Dapper;
using ErpSaaSApplication.Procurement;
using ErpSaaSDomain.Procurement;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Procurement;

public class SupplierRepository : DapperRepository<Supplier>, ISupplierRepository
{
    public SupplierRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Suppliers";

    protected override Supplier Map(dynamic r) => new Supplier(r.TenantId, r.Name, r.ContactEmail)
    {
        Id = r.Id, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Supplier e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.Suppliers (Id, TenantId, Name, ContactEmail, CreatedAt) VALUES (@Id,@TenantId,@Name,@ContactEmail,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Name, e.ContactEmail });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Supplier e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.Suppliers SET Name=@Name, ContactEmail=@ContactEmail, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name, e.ContactEmail });
}

public class PurchaseOrderRepository : DapperRepository<PurchaseOrder>, IPurchaseOrderRepository
{
    public PurchaseOrderRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.PurchaseOrders";

    protected override PurchaseOrder Map(dynamic r) => new PurchaseOrder(r.TenantId, r.PoNumber, r.SupplierId)
    {
        Id = r.Id, OrderDate = r.OrderDate, Status = (PoStatus)r.Status,
        CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, PurchaseOrder e, CancellationToken ct)
    {
        var rows = await conn.ExecuteAsync(
            "INSERT INTO erp.PurchaseOrders (Id, TenantId, PoNumber, SupplierId, Status, OrderDate, CreatedAt) VALUES (@Id,@TenantId,@PoNumber,@SupplierId,@Status,@OrderDate,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.PoNumber, e.SupplierId, Status = (int)e.Status, e.OrderDate });
        foreach (var line in e.Lines)
            await conn.ExecuteAsync(
                "INSERT INTO erp.PurchaseOrderLines (Id, PurchaseOrderId, ProductId, Quantity, UnitPrice) VALUES (@Id,@PurchaseOrderId,@ProductId,@Quantity,@UnitPrice)",
                new { line.Id, PurchaseOrderId = line.PurchaseOrderId, line.ProductId, line.Quantity, line.UnitPrice });
        return rows;
    }

    protected override async Task<int> UpdateAsync(SqlConnection conn, PurchaseOrder e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.PurchaseOrders SET Status=@Status, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, Status = (int)e.Status });

    public override async Task<PurchaseOrder?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        var po = await base.GetByIdAsync(id, tenantId, ct);
        if (po is null) return null;
        await using var conn = await Db.CreateConnectionAsync(ct);
        var lines = await conn.QueryAsync(
            "SELECT * FROM erp.PurchaseOrderLines WHERE PurchaseOrderId=@id", new { id });
        foreach (var l in lines) po.HydrateLine(l.ProductId, l.Quantity, l.UnitPrice);
        return po;
    }

    public async Task<IReadOnlyList<PurchaseOrder>> GetByStatusAsync(Guid tenantId, PoStatus status, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            "SELECT * FROM erp.PurchaseOrders WHERE TenantId=@t AND Status=@s ORDER BY OrderDate DESC",
            new { t = tenantId, s = (int)status });
        var list = new List<PurchaseOrder>();
        foreach (var r in rows)
        {
            var po = Map(r);
            var lines = await conn.QueryAsync("SELECT * FROM erp.PurchaseOrderLines WHERE PurchaseOrderId=@id", new { id = po.Id });
            foreach (var l in lines) po.HydrateLine(l.ProductId, l.Quantity, l.UnitPrice);
            list.Add(po);
        }
        return list;
    }
}
