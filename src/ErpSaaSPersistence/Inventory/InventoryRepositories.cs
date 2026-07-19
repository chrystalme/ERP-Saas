using Dapper;
using ErpSaaSApplication.Inventory;
using ErpSaaSDomain.Inventory;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Inventory;

public class ProductRepository : DapperRepository<Product>, IProductRepository
{
    public ProductRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Products";

    protected override Product Map(dynamic r) => new Product(r.TenantId, r.Sku, r.Name, r.Description)
    {
        Id = r.Id, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Product e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.Products (Id, TenantId, Sku, Name, Description, CreatedAt) VALUES (@Id,@TenantId,@Sku,@Name,@Description,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Sku, e.Name, e.Description });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Product e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.Products SET Name=@Name, Description=@Description, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name, e.Description });
}

public class WarehouseRepository : DapperRepository<Warehouse>, IWarehouseRepository
{
    public WarehouseRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Warehouses";

    protected override Warehouse Map(dynamic r) => new Warehouse(r.TenantId, r.Code, r.Name, r.Location)
    {
        Id = r.Id, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Warehouse e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.Warehouses (Id, TenantId, Code, Name, Location, CreatedAt) VALUES (@Id,@TenantId,@Code,@Name,@Location,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Code, e.Name, e.Location });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Warehouse e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.Warehouses SET Name=@Name, Location=@Location, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name, e.Location });
}

public class StockLevelRepository : DapperRepository<StockLevel>, IStockLevelRepository
{
    public StockLevelRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.StockLevels";

    protected override StockLevel Map(dynamic r) => new StockLevel(r.TenantId, r.ProductId, r.WarehouseId, r.Quantity)
    {
        Id = r.Id
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, StockLevel e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.StockLevels (Id, TenantId, ProductId, WarehouseId, Quantity) VALUES (@Id,@TenantId,@ProductId,@WarehouseId,@Quantity)",
            new { e.Id, e.TenantId, e.ProductId, e.WarehouseId, e.Quantity });

    protected override async Task<int> UpdateAsync(SqlConnection conn, StockLevel e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.StockLevels SET Quantity=@Quantity WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Quantity });

    public async Task<StockLevel?> GetAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var row = await conn.QuerySingleOrDefaultAsync(
            "SELECT * FROM erp.StockLevels WHERE TenantId=@t AND ProductId=@p AND WarehouseId=@w",
            new { t = tenantId, p = productId, w = warehouseId });
        return row is null ? null : Map(row);
    }
}

public class StockMovementRepository : DapperRepository<StockMovement>, IStockMovementRepository
{
    public StockMovementRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.StockMovements";

    protected override StockMovement Map(dynamic r) =>
        new StockMovement(r.TenantId, r.ProductId, r.Quantity, (MovementType)r.Type, r.FromWarehouseId, r.ToWarehouseId, r.Reference)
        {
            Id = r.Id, OccurredOn = r.OccurredOn
        };

    protected override async Task<int> InsertAsync(SqlConnection conn, StockMovement e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"INSERT INTO erp.StockMovements (Id, TenantId, ProductId, FromWarehouseId, ToWarehouseId, Quantity, Type, Reference, OccurredOn)
              VALUES (@Id,@TenantId,@ProductId,@FromWarehouseId,@ToWarehouseId,@Quantity,@Type,@Reference,@OccurredOn)",
            new { e.Id, e.TenantId, e.ProductId, e.FromWarehouseId, e.ToWarehouseId, e.Quantity, Type = (int)e.Type, e.Reference, e.OccurredOn });

    protected override async Task<int> UpdateAsync(SqlConnection conn, StockMovement e, CancellationToken ct)
        => await conn.ExecuteAsync("UPDATE erp.StockMovements SET Reference=@Reference WHERE Id=@Id", new { e.Id, e.Reference });
}
