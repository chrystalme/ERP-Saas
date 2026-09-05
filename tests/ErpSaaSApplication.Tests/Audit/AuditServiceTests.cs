using ErpSaaSApplication.Audit;
using ErpSaaSDomain.Audit;
using Moq;
using Xunit;

namespace ErpSaaSApplication.Tests.Audit;

public class AuditServiceTests
{
    private readonly Mock<IAuditLogRepository> _repo = new();
    private readonly AuditService _svc;
    private static readonly Guid Tenant = Guid.NewGuid();
    private static readonly Guid User = Guid.NewGuid();

    public AuditServiceTests() => _svc = new AuditService(_repo.Object);

    [Fact]
    public async Task LogAsync_creates_entry_in_repository()
    {
        await _svc.LogAsync(Tenant, User, "admin@erp.test", "Approve", "PurchaseOrder", "PO-001", null, "{\"status\":\"Approved\"}", "127.0.0.1");

        _repo.Verify(r => r.CreateAsync(It.Is<AuditLogEntry>(e =>
            e.TenantId == Tenant &&
            e.Action == "Approve" &&
            e.EntityType == "PurchaseOrder" &&
            e.EntityId == "PO-001"), It.IsAny<CancellationToken>()), Times.Once);
    }

    [Fact]
    public async Task GetRecentAsync_maps_to_dtos()
    {
        var entry = AuditLogEntry.Create(Tenant, User, "admin@erp.test", "Create", "Account", "1010");
        _repo.Setup(r => r.GetRecentAsync(Tenant, 10, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<AuditLogEntry> { entry });

        var dtos = await _svc.GetRecentAsync(Tenant, 10);

        Assert.Single(dtos);
        Assert.Equal("Create", dtos[0].Action);
        Assert.Equal("Account", dtos[0].EntityType);
        Assert.Equal("1010", dtos[0].EntityId);
    }
}
