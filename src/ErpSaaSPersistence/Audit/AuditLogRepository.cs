using Dapper;
using ErpSaaSDomain.Audit;

namespace ErpSaaSPersistence.Audit;

public class AuditLogRepository : IAuditLogRepository
{
    private readonly IDbConnectionFactory _db;

    public AuditLogRepository(IDbConnectionFactory db) => _db = db;

    public async Task CreateAsync(AuditLogEntry entry, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        await conn.ExecuteAsync(
            @"INSERT INTO erp.AuditLog (TenantId, UserId, UserEmail, Action, EntityType, EntityId, OldValues, NewValues, IpAddress, Timestamp)
              VALUES (@TenantId, @UserId, @UserEmail, @Action, @EntityType, @EntityId, @OldValues, @NewValues, @IpAddress, @Timestamp)",
            new
            {
                entry.TenantId, entry.UserId, entry.UserEmail,
                entry.Action, entry.EntityType, entry.EntityId,
                entry.OldValues, entry.NewValues, entry.IpAddress, entry.Timestamp
            });
    }

    public async Task<IReadOnlyList<AuditLogEntry>> GetByEntityAsync(Guid tenantId, string entityType, string entityId, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync<AuditLogEntry>(
            @"SELECT * FROM erp.AuditLog WHERE TenantId = @tenantId AND EntityType = @entityType AND EntityId = @entityId ORDER BY Timestamp DESC",
            new { tenantId, entityType, entityId });
        return rows.ToList();
    }

    public async Task<IReadOnlyList<AuditLogEntry>> GetRecentAsync(Guid tenantId, int limit = 100, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync<AuditLogEntry>(
            "SELECT TOP (@limit) * FROM erp.AuditLog WHERE TenantId = @tenantId ORDER BY Timestamp DESC",
            new { tenantId, limit });
        return rows.ToList();
    }

    public async Task<IReadOnlyList<AuditLogEntry>> GetByUserAsync(Guid tenantId, Guid userId, int limit = 100, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync<AuditLogEntry>(
            "SELECT TOP (@limit) * FROM erp.AuditLog WHERE TenantId = @tenantId AND UserId = @userId ORDER BY Timestamp DESC",
            new { tenantId, userId, limit });
        return rows.ToList();
    }
}
