using Dapper;
using ErpSaaSDomain.Notifications;

namespace ErpSaaSPersistence.Notifications;

public class NotificationRepository : INotificationRepository
{
    private readonly IDbConnectionFactory _db;

    public NotificationRepository(IDbConnectionFactory db) => _db = db;

    public async Task<Notification> CreateAsync(Notification notification, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        await conn.ExecuteAsync(
            @"INSERT INTO erp.Notifications (Id, TenantId, UserId, Title, Message, Type, Severity, ReferenceType, ReferenceId, IsRead, CreatedAt)
              VALUES (@Id, @TenantId, @UserId, @Title, @Message, @Type, @Severity, @ReferenceType, @ReferenceId, @IsRead, @CreatedAt)",
            new
            {
                notification.Id, notification.TenantId, notification.UserId,
                notification.Title, notification.Message, notification.Type,
                notification.Severity, notification.ReferenceType, notification.ReferenceId,
                notification.IsRead, notification.CreatedAt
            });
        return notification;
    }

    public async Task<IReadOnlyList<Notification>> GetByUserAsync(Guid tenantId, Guid userId, int limit = 50, bool unreadOnly = false, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        var where = unreadOnly ? "AND IsRead = 0" : "";
        var sql = $@"SELECT TOP (@limit) * FROM erp.Notifications
                     WHERE TenantId = @tenantId AND (UserId = @userId OR UserId IS NULL) {where}
                     ORDER BY CreatedAt DESC";
        var rows = await conn.QueryAsync<Notification>(sql, new { tenantId, userId, limit });
        return rows.ToList();
    }

    public async Task<int> GetUnreadCountAsync(Guid tenantId, Guid userId, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        return await conn.QuerySingleAsync<int>(
            "SELECT COUNT(*) FROM erp.Notifications WHERE TenantId = @tenantId AND (UserId = @userId OR UserId IS NULL) AND IsRead = 0",
            new { tenantId, userId });
    }

    public async Task MarkReadAsync(Guid tenantId, Guid notificationId, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        await conn.ExecuteAsync(
            "UPDATE erp.Notifications SET IsRead = 1 WHERE Id = @notificationId AND TenantId = @tenantId",
            new { notificationId, tenantId });
    }

    public async Task MarkAllReadAsync(Guid tenantId, Guid userId, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        await conn.ExecuteAsync(
            "UPDATE erp.Notifications SET IsRead = 1 WHERE TenantId = @tenantId AND (UserId = @userId OR UserId IS NULL) AND IsRead = 0",
            new { tenantId, userId });
    }

    public async Task<IReadOnlyList<Notification>> GetByTenantAsync(Guid tenantId, int limit = 50, CancellationToken ct = default)
    {
        await using var conn = await _db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync<Notification>(
            "SELECT TOP (@limit) * FROM erp.Notifications WHERE TenantId = @tenantId ORDER BY CreatedAt DESC",
            new { tenantId, limit });
        return rows.ToList();
    }
}
