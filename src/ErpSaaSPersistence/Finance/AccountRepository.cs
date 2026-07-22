using Dapper;
using ErpSaaSApplication.Finance;
using ErpSaaSDomain.Finance;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Finance;

public class AccountRepository : DapperRepository<Account>, IAccountRepository
{
    public AccountRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Accounts";

    protected override Account Map(dynamic r) => new Account(r.TenantId, r.Code, r.Name, (AccountType)r.Type, (string)r.CurrencyCode)
    {
        Id = r.Id,
        CreatedAt = r.CreatedAt,
        UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Account e, CancellationToken ct)
    {
        var sql = @"INSERT INTO erp.Accounts (Id, TenantId, Code, Name, Type, CurrencyCode, CreatedAt)
                    VALUES (@Id, @TenantId, @Code, @Name, @Type, @CurrencyCode, SYSUTCDATETIME())";
        return await conn.ExecuteAsync(sql, new { e.Id, e.TenantId, e.Code, e.Name, Type = (int)e.Type, e.CurrencyCode });
    }

    protected override async Task<int> UpdateAsync(SqlConnection conn, Account e, CancellationToken ct)
    {
        var sql = @"UPDATE erp.Accounts SET Name = @Name, CurrencyCode = @CurrencyCode, UpdatedAt = SYSUTCDATETIME() WHERE Id = @Id AND TenantId = @TenantId";
        return await conn.ExecuteAsync(sql, new { e.Id, e.TenantId, e.Name, e.CurrencyCode });
    }

    public async Task<Account?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var row = await conn.QuerySingleOrDefaultAsync(
            "SELECT * FROM erp.Accounts WHERE TenantId = @tenantId AND Code = @code",
            new { tenantId, code });
        return row is null ? null : Map(row);
    }

    public async Task<IReadOnlyList<Account>> GetByTypeAsync(Guid tenantId, AccountType type, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            "SELECT * FROM erp.Accounts WHERE TenantId = @tenantId AND Type = @type",
            new { tenantId, type = (int)type });
        return rows.Select(Map).ToList();
    }

    public async Task<IReadOnlyList<Finance.Dtos.TrialBalanceDto>> GetTrialBalanceAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                a.Id as AccountId,
                a.Code as AccountCode,
                a.Name as AccountName,
                a.Type as AccountType,
                COALESCE(SUM(CASE WHEN jel.Side = 0 THEN jel.Amount ELSE 0 END), 0) as DebitBalance,
                COALESCE(SUM(CASE WHEN jel.Side = 1 THEN jel.Amount ELSE 0 END), 0) as CreditBalance
            FROM erp.Accounts a
            LEFT JOIN erp.JournalEntryLines jel ON jel.AccountId = a.Id
            LEFT JOIN erp.JournalEntries je ON je.Id = jel.JournalEntryId AND je.TenantId = a.TenantId AND je.Status = 1 AND je.EntryDate <= @asOfDate
            WHERE a.TenantId = @tenantId
            GROUP BY a.Id, a.Code, a.Name, a.Type
            ORDER BY a.Code";

        var rows = await conn.QueryAsync(sql, new { tenantId, asOfDate });
        return rows.Select(r => new Finance.Dtos.TrialBalanceDto(
            r.AccountId, r.AccountCode, r.AccountName, r.AccountType.ToString(),
            (decimal)r.DebitBalance, (decimal)r.CreditBalance,
            (decimal)r.DebitBalance - (decimal)r.CreditBalance
        )).ToList();
    }

    public async Task<decimal> GetCashPositionAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT COALESCE(SUM(jel.Amount * 
                CASE WHEN jel.Side = 0 THEN 1 ELSE -1 END), 0)
            FROM erp.JournalEntryLines jel
            JOIN erp.JournalEntries je ON je.Id = jel.JournalEntryId
            JOIN erp.Accounts a ON a.Id = jel.AccountId
            WHERE je.TenantId = @tenantId 
              AND je.Status = 1 
              AND a.Type = 0  -- Asset
              AND (a.Code LIKE '10%' OR a.Code LIKE '11%' OR a.Code = '1000' OR a.Code = '1010' OR a.Code = '1020')";
        return await conn.ExecuteScalarAsync<decimal>(sql, new { tenantId });
    }

    public async Task<IReadOnlyList<Finance.Dtos.AccountBalanceDto>> GetAccountBalancesAsync(Guid tenantId, DateTime asOfDate, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = @"
            SELECT 
                a.Id as AccountId,
                a.Code as AccountCode,
                a.Name as AccountName,
                a.Type as AccountType,
                COALESCE(SUM(jel.Amount * CASE WHEN jel.Side = 0 THEN 1 ELSE -1 END), 0) as Balance
            FROM erp.Accounts a
            LEFT JOIN erp.JournalEntryLines jel ON jel.AccountId = a.Id
            LEFT JOIN erp.JournalEntries je ON je.Id = jel.JournalEntryId AND je.TenantId = a.TenantId AND je.Status = 1 AND je.EntryDate <= @asOfDate
            WHERE a.TenantId = @tenantId
            GROUP BY a.Id, a.Code, a.Name, a.Type
            HAVING COALESCE(SUM(jel.Amount * CASE WHEN jel.Side = 0 THEN 1 ELSE -1 END), 0) <> 0
            ORDER BY a.Code";
        var rows = await conn.QueryAsync(sql, new { tenantId, asOfDate });
        return rows.Select(r => new Finance.Dtos.AccountBalanceDto(
            r.AccountId, r.AccountCode, r.AccountName, r.AccountType.ToString(), (decimal)r.Balance
        )).ToList();
    }
}