using Dapper;
using ErpSaaSApplication.Finance;
using ErpSaaSDomain.Finance;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Finance;

public class AccountRepository : DapperRepository<Account>, IAccountRepository
{
    public AccountRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Accounts";

    protected override Account Map(dynamic r) => new Account(r.TenantId, r.Code, r.Name, (AccountType)r.Type)
    {
        Id = r.Id,
        CreatedAt = r.CreatedAt,
        UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Account e, CancellationToken ct)
    {
        var sql = @"INSERT INTO erp.Accounts (Id, TenantId, Code, Name, Type, CreatedAt)
                    VALUES (@Id, @TenantId, @Code, @Name, @Type, SYSUTCDATETIME())";
        return await conn.ExecuteAsync(sql, new { e.Id, e.TenantId, e.Code, e.Name, Type = (int)e.Type });
    }

    protected override async Task<int> UpdateAsync(SqlConnection conn, Account e, CancellationToken ct)
    {
        var sql = @"UPDATE erp.Accounts SET Name = @Name, UpdatedAt = SYSUTCDATETIME() WHERE Id = @Id AND TenantId = @TenantId";
        return await conn.ExecuteAsync(sql, new { e.Id, e.TenantId, e.Name });
    }

    public async Task<Account?> GetByCodeAsync(Guid tenantId, string code, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var row = await conn.QuerySingleOrDefaultAsync(
            "SELECT * FROM erp.Accounts WHERE TenantId = @tenantId AND Code = @code",
            new { tenantId, code });
        return row is null ? null : Map(row);
    }
}
