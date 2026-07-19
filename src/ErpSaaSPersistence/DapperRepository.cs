using Dapper;
using ErpSaaSDomain.Common;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence;

/// <summary>
/// Dapper-based implementation of the generic repository. Each concrete
/// repository supplies the table name and a dynamic-row→entity mapper. SQL is
/// never written in the domain or application layers.
/// </summary>
public abstract class DapperRepository<T> : IRepository<T> where T : Entity
{
    protected readonly IDbConnectionFactory Db;

    protected DapperRepository(IDbConnectionFactory db) => Db = db;

    protected abstract string TableName { get; }
    protected abstract T Map(dynamic row);
    protected abstract Task<int> InsertAsync(SqlConnection conn, T entity, CancellationToken ct);
    protected abstract Task<int> UpdateAsync(SqlConnection conn, T entity, CancellationToken ct);

    public virtual async Task<T?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = $"SELECT * FROM {TableName} WHERE Id = @id AND TenantId = @tenantId";
        var row = await conn.QuerySingleOrDefaultAsync(sql, new { id, tenantId });
        return row is null ? null : Map(row);
    }

    public async Task<IReadOnlyList<T>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = $"SELECT * FROM {TableName} WHERE TenantId = @tenantId ORDER BY CreatedAt DESC";
        var rows = await conn.QueryAsync(sql, new { tenantId });
        return rows.Select(Map).ToList();
    }

    public async Task AddAsync(T entity, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        await InsertAsync(conn, entity, ct);
    }

    public async Task UpdateAsync(T entity, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        await UpdateAsync(conn, entity, ct);
    }

    public async Task DeleteAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var sql = $"DELETE FROM {TableName} WHERE Id = @id AND TenantId = @tenantId";
        await conn.ExecuteAsync(sql, new { id, tenantId });
    }
}
