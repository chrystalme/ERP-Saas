using ErpSaaSApplication.Audit.Dtos;
using ErpSaaSDomain.Audit;

namespace ErpSaaSApplication.Audit;

public class AuditService
{
    private readonly IAuditLogRepository _repo;

    public AuditService(IAuditLogRepository repo) => _repo = repo;

    public async Task LogAsync(Guid tenantId, Guid? userId, string? userEmail,
        string action, string entityType, string entityId,
        string? oldValues = null, string? newValues = null, string? ipAddress = null,
        CancellationToken ct = default)
    {
        var entry = AuditLogEntry.Create(tenantId, userId, userEmail, action, entityType, entityId, oldValues, newValues, ipAddress);
        await _repo.CreateAsync(entry, ct);
    }

    public async Task<IReadOnlyList<AuditLogDto>> GetEntityHistoryAsync(Guid tenantId, string entityType, string entityId, CancellationToken ct = default)
    {
        var items = await _repo.GetByEntityAsync(tenantId, entityType, entityId, ct);
        return items.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<AuditLogDto>> GetRecentAsync(Guid tenantId, int limit = 100, CancellationToken ct = default)
    {
        var items = await _repo.GetRecentAsync(tenantId, limit, ct);
        return items.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<AuditLogDto>> GetUserActivityAsync(Guid tenantId, Guid userId, int limit = 100, CancellationToken ct = default)
    {
        var items = await _repo.GetByUserAsync(tenantId, userId, limit, ct);
        return items.Select(ToDto).ToList();
    }

    private static AuditLogDto ToDto(AuditLogEntry e) => new(
        e.Id, e.UserId, e.UserEmail, e.Action, e.EntityType,
        e.EntityId, e.OldValues, e.NewValues, e.IpAddress, e.Timestamp
    );
}
