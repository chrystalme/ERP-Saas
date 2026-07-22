using Dapper;
using ErpSaaSApplication.Finance;
using ErpSaaSDomain.Finance;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Finance;

public class JournalEntryRepository : DapperRepository<JournalEntry>, IJournalEntryRepository
{
    public JournalEntryRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.JournalEntries";

    protected override JournalEntry Map(dynamic r) => new JournalEntry(r.TenantId, r.Reference, r.Description, r.EntryDate, r.CurrencyCode, r.ExchangeRate)
    {
        Id = r.Id,
        CreatedAt = r.CreatedAt,
        UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(Microsoft.Data.SqlClient.SqlConnection conn, JournalEntry e, CancellationToken ct)
    {
        var sql = @"INSERT INTO erp.JournalEntries (Id, TenantId, EntryDate, Reference, Description, CurrencyCode, ExchangeRate, Status, CreatedAt)
                    VALUES (@Id, @TenantId, @EntryDate, @Reference, @Description, @CurrencyCode, @ExchangeRate, @Status, SYSUTCDATETIME())";
        var rows = await conn.ExecuteAsync(sql, new
        {
            e.Id, e.TenantId, e.EntryDate, e.Reference, e.Description,
            e.CurrencyCode, e.ExchangeRate,
            Status = (int)e.Status
        });
        foreach (var line in e.Lines)
        {
            await conn.ExecuteAsync(
                @"INSERT INTO erp.JournalLines (Id, JournalEntryId, AccountId, Amount, Side)
                  VALUES (@Id, @JournalEntryId, @AccountId, @Amount, @Side)",
                new { line.Id, JournalEntryId = line.JournalEntryId, line.AccountId, line.Amount, Side = (int)line.Side });
        }
        return rows;
    }

    protected override async Task<int> UpdateAsync(Microsoft.Data.SqlClient.SqlConnection conn, JournalEntry e, CancellationToken ct)
    {
        var sql = @"UPDATE erp.JournalEntries SET Status = @Status, UpdatedAt = SYSUTCDATETIME() WHERE Id = @Id AND TenantId = @TenantId";
        return await conn.ExecuteAsync(sql, new { e.Id, e.TenantId, Status = (int)e.Status });
    }

    public override async Task<JournalEntry?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        var entry = await base.GetByIdAsync(id, tenantId, ct);
        if (entry is null) return null;
        await using var conn = await Db.CreateConnectionAsync(ct);
        var lines = await conn.QueryAsync(
            "SELECT * FROM erp.JournalLines WHERE JournalEntryId = @id", new { id });
        foreach (var l in lines)
            entry.HydrateLine(l.AccountId, l.Amount, (LineSide)l.Side);
        return entry;
    }

    public async Task<IReadOnlyList<JournalEntry>> GetPostedAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT je.*, jl.Id as LineId, jl.JournalEntryId, jl.AccountId, jl.Amount, jl.Side
            FROM erp.JournalEntries je
            LEFT JOIN erp.JournalLines jl ON je.Id = jl.JournalEntryId
            WHERE je.TenantId = @tenantId AND je.Status = @status
            ORDER BY je.EntryDate DESC";
        var rows = await conn.QueryAsync(sql, new { tenantId, status = (int)JournalStatus.Posted });
        var dict = new Dictionary<Guid, JournalEntry>();
        foreach (var r in rows)
        {
            Guid entryId = r.Id;
            if (!dict.TryGetValue(entryId, out JournalEntry? entry))
            {
                entry = Map(r);
                dict[entry.Id] = entry;
            }
            if (r.LineId != null)
            {
                entry.HydrateLine(r.AccountId, r.Amount, (LineSide)r.Side);
            }
        }
        return dict.Values.ToList();
    }

    public async Task<IReadOnlyList<JournalEntry>> GetDraftsAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT je.*, jl.Id as LineId, jl.JournalEntryId, jl.AccountId, jl.Amount, jl.Side
            FROM erp.JournalEntries je
            LEFT JOIN erp.JournalLines jl ON je.Id = jl.JournalEntryId
            WHERE je.TenantId = @tenantId AND je.Status = @status
            ORDER BY je.CreatedAt DESC";
        var rows = await conn.QueryAsync(sql, new { tenantId, status = (int)JournalStatus.Draft });
        var dict = new Dictionary<Guid, JournalEntry>();
        foreach (var r in rows)
        {
            Guid entryId = r.Id;
            if (!dict.TryGetValue(entryId, out JournalEntry? entry))
            {
                entry = Map(r);
                dict[entry.Id] = entry;
            }
            if (r.LineId != null)
            {
                entry.HydrateLine(r.AccountId, r.Amount, (LineSide)r.Side);
            }
        }
        return dict.Values.ToList();
    }

    public async Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                YEAR(je.EntryDate) as Year,
                MONTH(je.EntryDate) as Month,
                SUM(CASE WHEN a.[Type] = 3 AND jl.Side = 1 THEN jl.Amount ELSE 0 END) as Revenue,
                SUM(CASE WHEN a.[Type] = 4 AND jl.Side = 0 THEN jl.Amount ELSE 0 END) as Expense
            FROM erp.JournalEntries je
            INNER JOIN erp.JournalLines jl ON je.Id = jl.JournalEntryId
            INNER JOIN erp.Accounts a ON jl.AccountId = a.Id
            WHERE je.TenantId = @tenantId AND je.Status = @status
            GROUP BY YEAR(je.EntryDate), MONTH(je.EntryDate)
            HAVING SUM(CASE WHEN a.[Type] IN (3,4) THEN jl.Amount ELSE 0 END) > 0
            ORDER BY Year, Month";
        var rows = await conn.QueryAsync(sql, new { tenantId, status = (int)JournalStatus.Posted });
        return rows.Select(r => new MonthlyAggregate(
            (int)r.Year, (int)r.Month, (decimal)(r.Revenue ?? 0), (decimal)(r.Expense ?? 0)
        )).ToList();
    }

    public async Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, DateTime fromDate, DateTime toDate, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                YEAR(je.EntryDate) as Year,
                MONTH(je.EntryDate) as Month,
                SUM(CASE WHEN a.[Type] = 3 AND jl.Side = 1 THEN jl.Amount ELSE 0 END) as Revenue,
                SUM(CASE WHEN a.[Type] = 4 AND jl.Side = 0 THEN jl.Amount ELSE 0 END) as Expense
            FROM erp.JournalEntries je
            INNER JOIN erp.JournalLines jl ON je.Id = jl.JournalEntryId
            INNER JOIN erp.Accounts a ON jl.AccountId = a.Id
            WHERE je.TenantId = @tenantId AND je.Status = @status
              AND je.EntryDate >= @fromDate AND je.EntryDate <= @toDate
            GROUP BY YEAR(je.EntryDate), MONTH(je.EntryDate)
            HAVING SUM(CASE WHEN a.[Type] IN (3,4) THEN jl.Amount ELSE 0 END) > 0
            ORDER BY Year, Month";
        var rows = await conn.QueryAsync(sql, new { tenantId, status = (int)JournalStatus.Posted, fromDate, toDate });
        return rows.Select(r => new MonthlyAggregate(
            (int)r.Year, (int)r.Month, (decimal)(r.Revenue ?? 0), (decimal)(r.Expense ?? 0)
        )).ToList();
    }
}