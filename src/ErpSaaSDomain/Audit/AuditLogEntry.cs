namespace ErpSaaSDomain.Audit;

public class AuditLogEntry
{
    public long Id { get; private set; }
    public Guid TenantId { get; private set; }
    public Guid? UserId { get; private set; }
    public string? UserEmail { get; private set; }
    public string Action { get; private set; } = string.Empty;
    public string EntityType { get; private set; } = string.Empty;
    public string EntityId { get; private set; } = string.Empty;
    public string? OldValues { get; private set; }
    public string? NewValues { get; private set; }
    public string? IpAddress { get; private set; }
    public DateTime Timestamp { get; private set; }

    private AuditLogEntry() { }

    public static AuditLogEntry Create(Guid tenantId, Guid? userId, string? userEmail,
        string action, string entityType, string entityId,
        string? oldValues = null, string? newValues = null, string? ipAddress = null)
    {
        return new AuditLogEntry
        {
            TenantId = tenantId,
            UserId = userId,
            UserEmail = userEmail,
            Action = action,
            EntityType = entityType,
            EntityId = entityId,
            OldValues = oldValues,
            NewValues = newValues,
            IpAddress = ipAddress,
            Timestamp = DateTime.UtcNow
        };
    }
}
