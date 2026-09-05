namespace ErpSaaSApplication.Audit.Dtos;

public record AuditLogDto(
    long Id,
    Guid? UserId,
    string? UserEmail,
    string Action,
    string EntityType,
    string EntityId,
    string? OldValues,
    string? NewValues,
    string? IpAddress,
    DateTime Timestamp
);
