namespace ErpSaaSDomain.Audit;

public interface IAuditLogRepository
{
    Task CreateAsync(AuditLogEntry entry, CancellationToken ct = default);
    Task<IReadOnlyList<AuditLogEntry>> GetByEntityAsync(Guid tenantId, string entityType, string entityId, CancellationToken ct = default);
    Task<IReadOnlyList<AuditLogEntry>> GetRecentAsync(Guid tenantId, int limit = 100, CancellationToken ct = default);
    Task<IReadOnlyList<AuditLogEntry>> GetByUserAsync(Guid tenantId, Guid userId, int limit = 100, CancellationToken ct = default);
}
