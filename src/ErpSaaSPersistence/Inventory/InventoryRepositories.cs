using Dapper;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Inventory.Dtos;
using ErpSaaSDomain.Inventory;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Inventory;

public class ProductRepository : DapperRepository<Product>, IProductRepository
{
    public ProductRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Products";

    protected override Product Map(dynamic r) => new Product(
        r.TenantId, r.Sku, r.Name, r.Description, 
        (string)r.UnitOfMeasure, r.DefaultReorderPoint, r.DefaultMaxLevel, 
        r.StandardCost is DBNull ? null : (decimal?)r.StandardCost)
    {
        Id = r.Id, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Product e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"INSERT INTO erp.Products (Id, TenantId, Sku, Name, Description, UnitOfMeasure, DefaultReorderPoint, DefaultMaxLevel, StandardCost, CreatedAt) 
              VALUES (@Id,@TenantId,@Sku,@Name,@Description,@UnitOfMeasure,@DefaultReorderPoint,@DefaultMaxLevel,@StandardCost,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Sku, e.Name, e.Description, e.UnitOfMeasure, e.DefaultReorderPoint, e.DefaultMaxLevel, e.StandardCost });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Product e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"UPDATE erp.Products SET Name=@Name, Description=@Description, UnitOfMeasure=@UnitOfMeasure, 
                DefaultReorderPoint=@DefaultReorderPoint, DefaultMaxLevel=@DefaultMaxLevel, StandardCost=@StandardCost, UpdatedAt=SYSUTCDATETIME() 
              WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name, e.Description, e.UnitOfMeasure, e.DefaultReorderPoint, e.DefaultMaxLevel, e.StandardCost });

    public async Task<Product?> GetBySkuAsync(Guid tenantId, string sku, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var row = await conn.QuerySingleOrDefaultAsync(
            "SELECT * FROM erp.Products WHERE TenantId = @tenantId AND Sku = @sku",
            new { tenantId, sku });
        return row is null ? null : Map(row);
    }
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
            @"INSERT INTO erp.Warehouses (Id, TenantId, Code, Name, Location, CreatedAt) VALUES (@Id,@TenantId,@Code,@Name,@Location,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Code, e.Name, e.Location });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Warehouse e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"UPDATE erp.Warehouses SET Name=@Name, Location=@Location, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name, e.Location });
}

public class StockLevelRepository : DapperRepository<StockLevel>, IStockLevelRepository
{
    public StockLevelRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.StockLevels";

    protected override StockLevel Map(dynamic r) => new StockLevel(
        r.TenantId, r.ProductId, r.WarehouseId, (int)r.Quantity, 
        r.ReorderPoint, r.MaxLevel, 
        r.AverageCost is DBNull ? 0m : (decimal)r.AverageCost)
    {
        Id = r.Id
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, StockLevel e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"INSERT INTO erp.StockLevels (Id, TenantId, ProductId, WarehouseId, Quantity, ReorderPoint, MaxLevel, AverageCost) 
              VALUES (@Id,@TenantId,@ProductId,@WarehouseId,@Quantity,@ReorderPoint,@MaxLevel,@AverageCost)",
            new { e.Id, e.TenantId, e.ProductId, e.WarehouseId, e.Quantity, e.ReorderPoint, e.MaxLevel, e.AverageCost });

    protected override async Task<int> UpdateAsync(SqlConnection conn, StockLevel e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"UPDATE erp.StockLevels SET Quantity=@Quantity, ReorderPoint=@ReorderPoint, MaxLevel=@MaxLevel, AverageCost=@AverageCost 
              WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Quantity, e.ReorderPoint, e.MaxLevel, e.AverageCost });

    public async Task<StockLevel?> GetAsync(Guid tenantId, Guid productId, Guid warehouseId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var row = await conn.QuerySingleOrDefaultAsync(
            @"SELECT * FROM erp.StockLevels WHERE TenantId=@t AND ProductId=@p AND WarehouseId=@w",
            new { t = tenantId, p = productId, w = warehouseId });
        return row is null ? null : Map(row);
    }

    public async Task<IReadOnlyList<StockLevel>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            @"SELECT * FROM erp.StockLevels WHERE TenantId=@t", new { t = tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<StockLevel>> GetLowStockAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT sl.* FROM erp.StockLevels sl
            INNER JOIN erp.Products p ON p.Id = sl.ProductId
            WHERE sl.TenantId = @tenantId 
              AND sl.ReorderPoint IS NOT NULL
              AND sl.Quantity <= sl.ReorderPoint";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<StockLevel>> GetOutOfStockAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            @"SELECT * FROM erp.StockLevels WHERE TenantId = @tenantId AND Quantity = 0", new { tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<StockLevelDetailDto>> GetWithDetailsAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                sl.*, p.Sku as ProductSku, p.Name as ProductName, p.UnitOfMeasure,
                w.Code as WarehouseCode, w.Name as WarehouseName
            FROM erp.StockLevels sl
            INNER JOIN erp.Products p ON p.Id = sl.ProductId
            INNER JOIN erp.Warehouses w ON w.Id = sl.WarehouseId
            WHERE sl.TenantId = @tenantId";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new StockLevelDetailDto(
            r.ProductId, r.ProductSku, r.ProductName, r.UnitOfMeasure,
            r.WarehouseId, r.WarehouseCode, r.WarehouseName,
            (int)r.Quantity, r.ReorderPoint, r.MaxLevel, (decimal)r.AverageCost,
            (decimal)r.AverageCost * (int)r.Quantity,
            GetStatus((int)r.Quantity, r.ReorderPoint)
        )).ToList();
    }

    private string GetStatus(int qty, int? reorderPoint)
    {
        if (qty == 0) return "Out of Stock";
        if (reorderPoint.HasValue && qty <= reorderPoint.Value) return "Low Stock";
        return "OK";
    }

    public async Task<decimal> GetTotalValuationAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"SELECT COALESCE(SUM(Quantity * AverageCost), 0) FROM erp.StockLevels WHERE TenantId = @tenantId";
        return await conn.ExecuteScalarAsync<decimal>(sql, new { tenantId });
    }

    public async Task<IReadOnlyList<StockValuationByWarehouseDto>> GetValuationByWarehouseAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT w.Id as WarehouseId, w.Code as WarehouseCode, w.Name as WarehouseName,
                   SUM(sl.Quantity * sl.AverageCost) as TotalValue,
                   COUNT(DISTINCT sl.ProductId) as UniqueSkus
            FROM erp.StockLevels sl
            INNER JOIN erp.Warehouses w ON w.Id = sl.WarehouseId
            WHERE sl.TenantId = @tenantId
            GROUP BY w.Id, w.Code, w.Name";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new StockValuationByWarehouseDto(
            r.WarehouseId, r.WarehouseCode, r.WarehouseName, (decimal)r.TotalValue, (int)r.UniqueSkus
        )).ToList();
    }

    public async Task<IReadOnlyList<StockTurnoverDto>> GetStockTurnoverAsync(Guid tenantId, int months, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var fromDate = DateTime.UtcNow.AddMonths(-months);
        var sql = @"
            SELECT 
                p.Id as ProductId, p.Sku as ProductSku, p.Name as ProductName,
                COALESCE(SUM(CASE WHEN sm.Type = 1 THEN sm.Quantity ELSE 0 END), 0) as TotalIssued,
                COALESCE(SUM(CASE WHEN sm.Type = 0 THEN sm.Quantity ELSE 0 END), 0) as TotalReceived,
                CASE WHEN COALESCE(AVG(sl.Quantity), 0) > 0 
                     THEN COALESCE(SUM(CASE WHEN sm.Type = 1 THEN sm.Quantity ELSE 0 END), 0) / AVG(sl.Quantity) 
                     ELSE 0 END as TurnoverRate,
                COALESCE(DATEDIFF(day, MAX(sm.OccurredOn), SYSUTCDATETIME()), 0) as DaysSinceLastMovement
            FROM erp.Products p
            LEFT JOIN erp.StockLevels sl ON sl.ProductId = p.Id AND sl.TenantId = p.TenantId
            LEFT JOIN erp.StockMovements sm ON sm.ProductId = p.Id AND sm.TenantId = p.TenantId AND sm.OccurredOn >= @fromDate
            WHERE p.TenantId = @tenantId
            GROUP BY p.Id, p.Sku, p.Name";
        var rows = await conn.QueryAsync(sql, new { tenantId, fromDate });
        return rows.Select(r => new StockTurnoverDto(
                    $"{(string)r.ProductSku} - {(string)r.ProductName}", (int)r.TotalReceived, (int)r.TotalIssued, (decimal)r.TurnoverRate
                )).ToList();
    }

    public async Task<IReadOnlyList<StockLevelDetailDto>> GetSlowMovingAsync(Guid tenantId, int monthsNoMovement, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var cutoffDate = DateTime.UtcNow.AddMonths(-monthsNoMovement);
        var sql = @"
            SELECT 
                sl.*, p.Sku as ProductSku, p.Name as ProductName, p.UnitOfMeasure,
                w.Code as WarehouseCode, w.Name as WarehouseName
            FROM erp.StockLevels sl
            INNER JOIN erp.Products p ON p.Id = sl.ProductId
            INNER JOIN erp.Warehouses w ON w.Id = sl.WarehouseId
            WHERE sl.TenantId = @tenantId 
              AND sl.Quantity > 0
              AND NOT EXISTS (
                  SELECT 1 FROM erp.StockMovements sm 
                  WHERE sm.ProductId = sl.ProductId 
                    AND (sm.FromWarehouseId = sl.WarehouseId OR sm.ToWarehouseId = sl.WarehouseId)
                    AND sm.OccurredOn >= @cutoffDate
                    AND sm.TenantId = sl.TenantId
              )";
        var rows = await conn.QueryAsync(sql, new { tenantId, cutoffDate });
        return rows.Select(r => new StockLevelDetailDto(
            r.ProductId, r.ProductSku, r.ProductName, r.UnitOfMeasure,
            r.WarehouseId, r.WarehouseCode, r.WarehouseName,
            (int)r.Quantity, r.ReorderPoint, r.MaxLevel, (decimal)r.AverageCost,
            (decimal)r.AverageCost * (int)r.Quantity,
            "Slow Moving"
        )).ToList();
    }

    public async Task<IReadOnlyList<ReorderRecommendationDto>> GetReorderRecommendationsAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                sl.ProductId, p.Sku as ProductSku, p.Name as ProductName, p.UnitOfMeasure,
                sl.WarehouseId, w.Code as WarehouseCode, w.Name as WarehouseName,
                sl.Quantity as CurrentQty, sl.ReorderPoint, sl.MaxLevel,
                CASE 
                    WHEN sl.MaxLevel IS NOT NULL AND sl.MaxLevel > sl.Quantity 
                    THEN sl.MaxLevel - sl.Quantity 
                    ELSE 0 
                END as RecommendedQty
            FROM erp.StockLevels sl
            INNER JOIN erp.Products p ON p.Id = sl.ProductId
            INNER JOIN erp.Warehouses w ON w.Id = sl.WarehouseId
            WHERE sl.TenantId = @tenantId 
              AND sl.ReorderPoint IS NOT NULL 
              AND sl.Quantity <= sl.ReorderPoint";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new ReorderRecommendationDto(
            r.ProductId, r.ProductSku, r.ProductName, r.UnitOfMeasure,
            r.WarehouseId, r.WarehouseCode, (int)r.CurrentQty, (int)r.ReorderPoint, r.MaxLevel ?? 0, (int)r.RecommendedQty, 0m
        )).ToList();
    }
}

public class StockMovementRepository : DapperRepository<StockMovement>, IStockMovementRepository
{
    public StockMovementRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.StockMovements";

    protected override StockMovement Map(dynamic r) =>
        new StockMovement(r.TenantId, r.ProductId, (int)r.Quantity, (MovementType)r.Type, r.FromWarehouseId, r.ToWarehouseId, r.Reference)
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

    public async Task<IReadOnlyList<StockMovement>> GetByProductAsync(Guid tenantId, Guid productId, int limit, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            @"SELECT * FROM erp.StockMovements WHERE TenantId = @tenantId AND ProductId = @productId ORDER BY OccurredOn DESC OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY",
            new { tenantId, productId, limit });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<StockMovement>> GetRecentAsync(Guid tenantId, int limit, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            @"SELECT * FROM erp.StockMovements WHERE TenantId = @tenantId ORDER BY OccurredOn DESC OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY",
            new { tenantId, limit });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<StockMovement>> GetByDateRangeAsync(Guid tenantId, DateTime from, DateTime to, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            @"SELECT * FROM erp.StockMovements WHERE TenantId = @tenantId AND OccurredOn >= @from AND OccurredOn <= @to ORDER BY OccurredOn DESC",
            new { tenantId, from, to });
        return rows.Select(Map).ToList();
    }
}