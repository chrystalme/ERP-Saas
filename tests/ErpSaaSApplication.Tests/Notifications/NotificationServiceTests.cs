using ErpSaaSApplication.Notifications;
using ErpSaaSDomain.Notifications;
using Moq;
using Xunit;

namespace ErpSaaSApplication.Tests.Notifications;

public class NotificationServiceTests
{
    private readonly Mock<INotificationRepository> _repo = new();
    private readonly NotificationService _svc;
    private static readonly Guid Tenant = Guid.NewGuid();
    private static readonly Guid User = Guid.NewGuid();

    public NotificationServiceTests() => _svc = new NotificationService(_repo.Object);

    [Fact]
    public async Task CreateAsync_persists_and_returns_notification()
    {
        var result = await _svc.CreateAsync(Tenant, User, "Low Stock", "SKU-001 is below threshold", "StockAlert", "Warning");

        Assert.Equal("Low Stock", result.Title);
        Assert.Equal("StockAlert", result.Type);
        Assert.Equal("Warning", result.Severity);
        Assert.False(result.IsRead);
        _repo.Verify(r => r.CreateAsync(It.IsAny<Notification>(), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetUnreadCountAsync_delegates_to_repository()
    {
        _repo.Setup(r => r.GetUnreadCountAsync(Tenant, User, It.IsAny<CancellationToken>())).ReturnsAsync(5);

        var count = await _svc.GetUnreadCountAsync(Tenant, User);

        Assert.Equal(5, count);
    }

    [Fact]
    public async Task MarkReadAsync_delegates_to_repository()
    {
        var notifId = Guid.NewGuid();

        await _svc.MarkReadAsync(Tenant, notifId);

        _repo.Verify(r => r.MarkReadAsync(Tenant, notifId, It.IsAny<CancellationToken>()), Times.Once);
    }
}
