using ErpSaaSApplication.Notifications.Dtos;
using ErpSaaSDomain.Notifications;

namespace ErpSaaSApplication.Notifications;

public class NotificationService
{
    private readonly INotificationRepository _repo;

    public NotificationService(INotificationRepository repo) => _repo = repo;

    public async Task<NotificationDto> CreateAsync(Guid tenantId, Guid? userId, string title, string message,
        string type, string severity = "Info", string? referenceType = null, string? referenceId = null,
        CancellationToken ct = default)
    {
        var notification = Notification.Create(tenantId, userId, title, message, type, severity, referenceType, referenceId);
        await _repo.CreateAsync(notification, ct);
        return ToDto(notification);
    }

    public async Task<IReadOnlyList<NotificationDto>> GetUserNotificationsAsync(Guid tenantId, Guid userId,
        int limit = 50, bool unreadOnly = false, CancellationToken ct = default)
    {
        var items = await _repo.GetByUserAsync(tenantId, userId, limit, unreadOnly, ct);
        return items.Select(ToDto).ToList();
    }

    public Task<int> GetUnreadCountAsync(Guid tenantId, Guid userId, CancellationToken ct = default)
        => _repo.GetUnreadCountAsync(tenantId, userId, ct);

    public Task MarkReadAsync(Guid tenantId, Guid notificationId, CancellationToken ct = default)
        => _repo.MarkReadAsync(tenantId, notificationId, ct);

    public Task MarkAllReadAsync(Guid tenantId, Guid userId, CancellationToken ct = default)
        => _repo.MarkAllReadAsync(tenantId, userId, ct);

    public async Task<IReadOnlyList<NotificationDto>> GetTenantNotificationsAsync(Guid tenantId, int limit = 50, CancellationToken ct = default)
    {
        var items = await _repo.GetByTenantAsync(tenantId, limit, ct);
        return items.Select(ToDto).ToList();
    }

    private static NotificationDto ToDto(Notification n) => new(
        n.Id, n.Title, n.Message, n.Type, n.Severity,
        n.ReferenceType, n.ReferenceId, n.IsRead, n.CreatedAt
    );
}
