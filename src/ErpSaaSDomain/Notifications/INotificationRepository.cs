namespace ErpSaaSDomain.Notifications;

public interface INotificationRepository
{
    Task<Notification> CreateAsync(Notification notification, CancellationToken ct = default);
    Task<IReadOnlyList<Notification>> GetByUserAsync(Guid tenantId, Guid userId, int limit = 50, bool unreadOnly = false, CancellationToken ct = default);
    Task<int> GetUnreadCountAsync(Guid tenantId, Guid userId, CancellationToken ct = default);
    Task MarkReadAsync(Guid tenantId, Guid notificationId, CancellationToken ct = default);
    Task MarkAllReadAsync(Guid tenantId, Guid userId, CancellationToken ct = default);
    Task<IReadOnlyList<Notification>> GetByTenantAsync(Guid tenantId, int limit = 50, CancellationToken ct = default);
}
