using Dapper;
using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSDomain.Finance;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Finance;

public class InvoiceRepository : DapperRepository<Invoice>, IInvoiceRepository
{
    public InvoiceRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Invoices";

    protected override Invoice Map(dynamic r) => new Invoice(
        r.TenantId, r.InvoiceNumber, r.Amount, r.PartyId, 
        (string)r.CurrencyCode, (decimal)r.ExchangeRate)
    {
        Id = r.Id,
        IssuedOn = r.IssuedOn,
        Status = (InvoiceStatus)r.Status,
        CreatedAt = r.CreatedAt,
        UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Invoice e, CancellationToken ct)
    {
        var sql = @"INSERT INTO erp.Invoices (Id, TenantId, InvoiceNumber, PartyId, Amount, CurrencyCode, ExchangeRate, IssuedOn, Status, CreatedAt)
                    VALUES (@Id, @TenantId, @InvoiceNumber, @PartyId, @Amount, @CurrencyCode, @ExchangeRate, @IssuedOn, @Status, SYSUTCDATETIME())";
        return await conn.ExecuteAsync(sql, new
        {
            e.Id, e.TenantId, e.InvoiceNumber, e.PartyId, e.Amount,
            e.CurrencyCode, e.ExchangeRate,
            IssuedOn = e.IssuedOn, Status = (int)e.Status
        });
    }

    protected override async Task<int> UpdateAsync(SqlConnection conn, Invoice e, CancellationToken ct)
    {
        var sql = @"UPDATE erp.Invoices SET Status = @Status, UpdatedAt = SYSUTCDATETIME() WHERE Id = @Id AND TenantId = @TenantId";
        return await conn.ExecuteAsync(sql, new { e.Id, e.TenantId, Status = (int)e.Status });
    }

    public async Task<IReadOnlyList<Invoice>> GetByStatusAsync(Guid tenantId, InvoiceStatus status, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            "SELECT * FROM erp.Invoices WHERE TenantId = @tenantId AND Status = @status", new { tenantId, status = (int)status });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<Invoice>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            "SELECT * FROM erp.Invoices WHERE TenantId = @tenantId", new { tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<Invoice>> GetOverdueAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT * FROM erp.Invoices 
            WHERE TenantId = @tenantId 
              AND Status = 0  -- Open
              AND IssuedOn < DATEADD(day, -30, SYSUTCDATETIME())";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<Invoice>> GetByDateRangeAsync(Guid tenantId, DateTime from, DateTime to, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            "SELECT * FROM erp.Invoices WHERE TenantId = @tenantId AND IssuedOn >= @from AND IssuedOn <= @to", 
            new { tenantId, from, to });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<AgedPayableDto>> GetAgedPayablesAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                i.Id as InvoiceId, i.InvoiceNumber, 
                COALESCE(s.Name, 'Unknown') as SupplierName,
                i.IssuedOn + INTERVAL '30' DAY as DueDate,
                i.Amount * i.ExchangeRate as Amount,
                i.Amount * i.ExchangeRate as AmountBaseCurrency,
                DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) as DaysOverdue,
                CASE 
                    WHEN DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) <= 30 THEN '0-30'
                    WHEN DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) <= 60 THEN '31-60'
                    WHEN DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) <= 90 THEN '61-90'
                    ELSE '90+' END as Bucket
            FROM erp.Invoices i
            LEFT JOIN erp.Suppliers s ON i.PartyId = s.Id
            WHERE i.TenantId = @tenantId 
              AND i.Status = 0  -- Open
              AND i.PartyId IS NOT NULL  -- Payables
              AND i.IssuedOn < SYSUTCDATETIME() - INTERVAL '30' DAY";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new AgedPayableDto(
            r.InvoiceId, r.InvoiceNumber, (string)r.SupplierName, r.DueDate, 
            (decimal)r.Amount, (decimal)r.AmountBaseCurrency, (int)r.DaysOverdue, (string)r.Bucket
        )).ToList();
    }

    public async Task<IReadOnlyList<AgedReceivableDto>> GetAgedReceivablesAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                i.Id as InvoiceId, i.InvoiceNumber, 
                COALESCE(c.Name, 'Unknown') as CustomerName,
                i.IssuedOn + INTERVAL '30' DAY as DueDate,
                i.Amount * i.ExchangeRate as Amount,
                i.Amount * i.ExchangeRate as AmountBaseCurrency,
                DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) as DaysOverdue,
                CASE 
                    WHEN DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) <= 30 THEN '0-30'
                    WHEN DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) <= 60 THEN '31-60'
                    WHEN DATEDIFF(day, i.IssuedOn + INTERVAL '30' DAY, SYSUTCDATETIME()) <= 90 THEN '61-90'
                    ELSE '90+' END as Bucket
            FROM erp.Invoices i
            LEFT JOIN erp.Customers c ON i.PartyId = c.Id
            WHERE i.TenantId = @tenantId 
              AND i.Status = 0  -- Open
              AND i.PartyId IS NOT NULL  -- Receivables
              AND i.IssuedOn < SYSUTCDATETIME() - INTERVAL '30' DAY";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(r => new AgedReceivableDto(
            r.InvoiceId, r.InvoiceNumber, (string)r.CustomerName, r.DueDate, 
            (decimal)r.Amount, (decimal)r.AmountBaseCurrency, (int)r.DaysOverdue, (string)r.Bucket
        )).ToList();
    }
}