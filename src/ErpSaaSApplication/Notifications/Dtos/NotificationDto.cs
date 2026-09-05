namespace ErpSaaSApplication.Notifications.Dtos;

public record NotificationDto(
    Guid Id,
    string Title,
    string Message,
    string Type,
    string Severity,
    string? ReferenceType,
    string? ReferenceId,
    bool IsRead,
    DateTime CreatedAt
);
