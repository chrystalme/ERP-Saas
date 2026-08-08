using Dapper;
using ErpSaaSApplication.Procurement;
using ErpSaaSApplication.Procurement.Dtos;
using ErpSaaSDomain.Procurement;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Procurement;

public class SupplierCategoryRepository : DapperRepository<SupplierCategory>, ISupplierCategoryRepository
{
    public SupplierCategoryRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.SupplierCategories";

    protected override SupplierCategory Map(dynamic r) => new SupplierCategory(
        r.TenantId, r.Name, r.Description, r.ParentCategoryId, r.DisplayOrder)
    {
        Id = r.Id, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, SupplierCategory e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"INSERT INTO erp.SupplierCategories (Id, TenantId, Name, Description, ParentCategoryId, DisplayOrder, CreatedAt)
              VALUES (@Id,@TenantId,@Name,@Description,@ParentCategoryId,@DisplayOrder,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Name, e.Description, e.ParentCategoryId, e.DisplayOrder });

    protected override async Task<int> UpdateAsync(SqlConnection conn, SupplierCategory e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"UPDATE erp.SupplierCategories SET Name=@Name, Description=@Description, ParentCategoryId=@ParentCategoryId, DisplayOrder=@DisplayOrder, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name, e.Description, e.ParentCategoryId, e.DisplayOrder });

    public async Task<IReadOnlyList<SupplierCategory>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            "SELECT * FROM erp.SupplierCategories WHERE TenantId = @tenantId ORDER BY DisplayOrder, Name", new { tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task<SupplierCategory> CreateAsync(Guid tenantId, string name, Guid? parentCategoryId, CancellationToken ct = default)
    {
        var category = new SupplierCategory(tenantId, name, null, parentCategoryId, 0);
        await AddAsync(category, ct);
        return category;
    }

    public async Task<SupplierCategory> UpdateAsync(Guid tenantId, Guid id, string name, Guid? parentCategoryId, CancellationToken ct = default)
    {
        var category = await GetByIdAsync(id, tenantId, ct)
            ?? throw new KeyNotFoundException("Supplier category not found for tenant.");
        category.Update(name, null, parentCategoryId, 0);
        await UpdateAsync(category, ct);
        return category;
    }
}

public class SupplierRepository : DapperRepository<Supplier>, ISupplierRepository
{
    public SupplierRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Suppliers";

    protected override Supplier Map(dynamic r) => new Supplier(
        r.TenantId, r.Name, r.ContactEmail, r.CategoryId)
    {
        Id = r.Id, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Supplier e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"INSERT INTO erp.Suppliers (Id, TenantId, Name, ContactEmail, CategoryId, CreatedAt) VALUES (@Id,@TenantId,@Name,@ContactEmail,@CategoryId,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Name, e.ContactEmail, e.CategoryId });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Supplier e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"UPDATE erp.Suppliers SET Name=@Name, ContactEmail=@ContactEmail, CategoryId=@CategoryId, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name, e.ContactEmail, e.CategoryId });

    public async Task<IReadOnlyList<Supplier>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            @"SELECT s.*, c.Name as CategoryName FROM erp.Suppliers s LEFT JOIN erp.SupplierCategories c ON s.CategoryId = c.Id WHERE s.TenantId = @tenantId ORDER BY s.Name", 
            new { tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<SupplierPerformanceDtoInternal>> GetSupplierPerformanceAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                s.Id as SupplierId, s.Name as SupplierName, s.CategoryId,
                c.Name as CategoryName,
                COUNT(po.Id) as TotalPOs,
                SUM(CASE WHEN po.Status = 2 AND po.ExpectedReceiptDate IS NOT NULL AND po.ExpectedReceiptDate >= po.OrderDate THEN 1 ELSE 0 END) as OnTimeReceipts,
                SUM(CASE WHEN po.Status = 2 AND po.ExpectedReceiptDate IS NOT NULL AND po.ExpectedReceiptDate < po.OrderDate THEN 1 ELSE 0 END) as LateReceipts,
                AVG(CASE WHEN po.Status = 2 AND po.ExpectedReceiptDate IS NOT NULL THEN DATEDIFF(day, po.OrderDate, po.ExpectedReceiptDate) END) as AvgLeadTimeDays,
                COALESCE(SUM(po_lines.TotalLineAmount * po.ExchangeRate), 0) as TotalSpend
            FROM erp.Suppliers s
            LEFT JOIN erp.SupplierCategories c ON s.CategoryId = c.Id
            LEFT JOIN erp.PurchaseOrders po ON po.SupplierId = s.Id
            LEFT JOIN (
                SELECT PurchaseOrderId, SUM(Quantity * UnitPrice) as TotalLineAmount
                FROM erp.PurchaseOrderLines
                GROUP BY PurchaseOrderId
            ) po_lines ON po_lines.PurchaseOrderId = po.Id
            WHERE s.TenantId = @tenantId
            GROUP BY s.Id, s.Name, s.CategoryId, c.Name";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new SupplierPerformanceDtoInternal(
            r.SupplierId, r.SupplierName, r.CategoryId, r.CategoryName,
            (int)r.TotalPOs, (int)r.OnTimeReceipts, (int)r.LateReceipts,
            r.TotalPOs > 0 ? (decimal)r.OnTimeReceipts / r.TotalPOs * 100 : 0,
            r.AvgLeadTimeDays ?? 0, r.TotalSpend ?? 0, 0
        )).ToList();
    }
}

public class PurchaseOrderRepository : DapperRepository<PurchaseOrder>, IPurchaseOrderRepository
{
    public PurchaseOrderRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.PurchaseOrders";

    protected override PurchaseOrder Map(dynamic r) => new PurchaseOrder(
        r.TenantId, r.PoNumber, r.SupplierId, r.CurrencyCode, r.ExchangeRate)
    {
        Id = r.Id, OrderDate = r.OrderDate, Status = (PoStatus)r.Status,
        CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, PurchaseOrder e, CancellationToken ct)
    {
        var rows = await conn.ExecuteAsync(
            @"INSERT INTO erp.PurchaseOrders (Id, TenantId, PoNumber, SupplierId, CurrencyCode, ExchangeRate, Status, OrderDate, ExpectedReceiptDate, CreatedAt) VALUES (@Id,@TenantId,@PoNumber,@SupplierId,@CurrencyCode,@ExchangeRate,@Status,@OrderDate,@ExpectedReceiptDate,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.PoNumber, e.SupplierId, e.CurrencyCode, e.ExchangeRate, Status = (int)e.Status, e.OrderDate, e.ExpectedReceiptDate });
        foreach (var line in e.Lines)
            await conn.ExecuteAsync(
                @"INSERT INTO erp.PurchaseOrderLines (Id, PurchaseOrderId, ProductId, Quantity, UnitPrice) VALUES (@Id,@PurchaseOrderId,@ProductId,@Quantity,@UnitPrice)",
                new { line.Id, PurchaseOrderId = line.PurchaseOrderId, line.ProductId, line.Quantity, line.UnitPrice });
        return rows;
    }

    protected override async Task<int> UpdateAsync(SqlConnection conn, PurchaseOrder e, CancellationToken ct)
        => await conn.ExecuteAsync(
            @"UPDATE erp.PurchaseOrders SET Status=@Status, ExpectedReceiptDate=@ExpectedReceiptDate, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, Status = (int)e.Status, e.ExpectedReceiptDate });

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
            @"SELECT po.*, s.Name as SupplierName FROM erp.PurchaseOrders po LEFT JOIN erp.Suppliers s ON po.SupplierId = s.Id WHERE po.TenantId=@t AND po.Status=@s ORDER BY po.OrderDate DESC",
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

    public async Task<IReadOnlyList<PurchaseOrder>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            @"SELECT po.*, s.Name as SupplierName FROM erp.PurchaseOrders po LEFT JOIN erp.Suppliers s ON po.SupplierId = s.Id WHERE po.TenantId = @tenantId ORDER BY po.OrderDate DESC",
            new { tenantId });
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

    public async Task<IReadOnlyList<DraftPoDto>> GetDraftPOsAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT po.Id as PoId, po.PoNumber, s.Name as SupplierName, po.OrderDate, 
                   SUM(pol.Quantity * pol.UnitPrice) as Total, po.CurrencyCode, COUNT(pol.Id) as LineCount
            FROM erp.PurchaseOrders po
            LEFT JOIN erp.Suppliers s ON po.SupplierId = s.Id
            LEFT JOIN erp.PurchaseOrderLines pol ON pol.PurchaseOrderId = po.Id
            WHERE po.TenantId = @tenantId AND po.Status = 0
            GROUP BY po.Id, po.PoNumber, s.Name, po.OrderDate, po.CurrencyCode";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new DraftPoDto(
            r.PoId, r.PoNumber, r.SupplierName, r.OrderDate, (decimal)r.Total, (string)r.CurrencyCode, (int)r.LineCount
        )).ToList();
    }

    public async Task<IReadOnlyList<ApprovedNotReceivedDto>> GetApprovedNotReceivedAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT po.Id as PoId, po.PoNumber, s.Name as SupplierName, po.OrderDate, po.ExpectedReceiptDate, 
                   SUM(pol.Quantity * pol.UnitPrice) as TotalAmount, po.CurrencyCode,
                   DATEDIFF(day, po.OrderDate, SYSUTCDATETIME()) as DaysSinceApproved
            FROM erp.PurchaseOrders po
            LEFT JOIN erp.Suppliers s ON po.SupplierId = s.Id
            LEFT JOIN erp.PurchaseOrderLines pol ON pol.PurchaseOrderId = po.Id
            WHERE po.TenantId = @tenantId AND po.Status = 1
            GROUP BY po.Id, po.PoNumber, s.Name, po.OrderDate, po.ExpectedReceiptDate, po.CurrencyCode";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new ApprovedNotReceivedDto(
            r.PoId, r.PoNumber, r.SupplierName, r.OrderDate, r.ExpectedReceiptDate, (decimal)r.TotalAmount, (string)r.CurrencyCode, (int)r.DaysSinceApproved
        )).ToList();
    }

    public async Task<IReadOnlyList<OverdueReceiptDto>> GetOverdueReceiptsAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT po.Id as PoId, po.PoNumber, s.Name as SupplierName, po.OrderDate, po.ExpectedReceiptDate, 
                   SUM(pol.Quantity * pol.UnitPrice) as TotalAmount, po.CurrencyCode,
                   DATEDIFF(day, po.ExpectedReceiptDate, SYSUTCDATETIME()) as DaysOverdue
            FROM erp.PurchaseOrders po
            LEFT JOIN erp.Suppliers s ON po.SupplierId = s.Id
            LEFT JOIN erp.PurchaseOrderLines pol ON pol.PurchaseOrderId = po.Id
            WHERE po.TenantId = @tenantId AND po.Status = 1 AND po.ExpectedReceiptDate IS NOT NULL AND po.ExpectedReceiptDate < SYSUTCDATETIME()
            GROUP BY po.Id, po.PoNumber, s.Name, po.OrderDate, po.ExpectedReceiptDate, po.CurrencyCode";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new OverdueReceiptDto(
            r.PoId, r.PoNumber, r.SupplierName, r.OrderDate, r.ExpectedReceiptDate, (int)r.DaysOverdue, (decimal)r.TotalAmount, (string)r.CurrencyCode
        )).ToList();
    }

    public async Task<decimal> GetCommittedSpendAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT COALESCE(SUM(pol.Quantity * pol.UnitPrice * po.ExchangeRate), 0) 
            FROM erp.PurchaseOrders po
            LEFT JOIN erp.PurchaseOrderLines pol ON pol.PurchaseOrderId = po.Id
            WHERE po.TenantId = @tenantId AND po.Status = 1";
        return await conn.ExecuteScalarAsync<decimal>(sql, new { tenantId });
    }

    public async Task<IReadOnlyList<SpendByCategoryDtoInternal>> GetSpendByCategoryAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT c.Id as CategoryId, c.Name as CategoryName,
                   COALESCE(SUM(pol.Quantity * pol.UnitPrice * po.ExchangeRate), 0) as TotalSpend,
                   COUNT(DISTINCT po.Id) as POCount
            FROM erp.PurchaseOrders po
            LEFT JOIN erp.Suppliers s ON po.SupplierId = s.Id
            LEFT JOIN erp.SupplierCategories c ON s.CategoryId = c.Id
            LEFT JOIN erp.PurchaseOrderLines pol ON pol.PurchaseOrderId = po.Id
            WHERE po.TenantId = @tenantId AND po.Status IN (1, 2)
            GROUP BY c.Id, c.Name";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        var list = rows.Select(r => new SpendByCategoryDtoInternal(
            r.CategoryId is DBNull or null ? Guid.Empty : (Guid)r.CategoryId,
            r.CategoryName is DBNull or null ? "Uncategorized" : (string)r.CategoryName,
            (decimal)r.TotalSpend, (int)r.POCount, 0
        )).ToList();
        
        var total = list.Sum(x => x.TotalSpend);
        var updatedList = list.Select(item => item with { Percentage = total > 0 ? item.TotalSpend / total * 100 : 0 }).ToList();
        return updatedList;
    }

    public async Task<IReadOnlyList<SpendByMonthDtoInternal>> GetSpendByMonthAsync(Guid tenantId, int months, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT YEAR(po.OrderDate) as Year, MONTH(po.OrderDate) as Month,
                   SUM(pol.Quantity * pol.UnitPrice * po.ExchangeRate) as TotalSpend,
                   COUNT(DISTINCT po.Id) as POCount
            FROM erp.PurchaseOrders po
            LEFT JOIN erp.PurchaseOrderLines pol ON pol.PurchaseOrderId = po.Id
            WHERE po.TenantId = @tenantId AND po.Status IN (1, 2) 
              AND po.OrderDate >= DATEADD(month, -@months, SYSUTCDATETIME())
            GROUP BY YEAR(po.OrderDate), MONTH(po.OrderDate)
            ORDER BY Year, Month";
        var rows = await conn.QueryAsync(sql, new { tenantId, months });
        return rows.Select(r => new SpendByMonthDtoInternal(
            (int)r.Year, (int)r.Month, (decimal)r.TotalSpend, (int)r.POCount
        )).ToList();
    }

    public async Task<IReadOnlyList<RecentPoActivityDtoInternal>> GetRecentActivityAsync(Guid tenantId, int limit, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT po.Id as PoId, po.PoNumber, 
                   CASE WHEN po.Status = 0 THEN 'Created' WHEN po.Status = 1 THEN 'Approved' WHEN po.Status = 2 THEN 'Received' ELSE 'Cancelled' END as Type,
                   po.OrderDate as Date, po.Status,
                   SUM(pol.Quantity * pol.UnitPrice) as Amount, po.CurrencyCode
            FROM erp.PurchaseOrders po
            LEFT JOIN erp.PurchaseOrderLines pol ON pol.PurchaseOrderId = po.Id
            WHERE po.TenantId = @tenantId
            GROUP BY po.Id, po.PoNumber, po.Status, po.OrderDate, po.CurrencyCode, po.CreatedAt
            ORDER BY po.CreatedAt DESC
            OFFSET 0 ROWS FETCH NEXT @limit ROWS ONLY";
        var rows = await conn.QueryAsync(sql, new { tenantId, limit });
        return rows.Select(r => new RecentPoActivityDtoInternal(
            r.PoId, r.PoNumber, r.Type, r.Date, r.Status.ToString(), (decimal)r.Amount, (string)r.CurrencyCode
        )).ToList();
    }
}