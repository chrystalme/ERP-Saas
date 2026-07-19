using ErpSaaSApplication.Hr;
using ErpSaaSDomain.Hr;
using Moq;
using Xunit;

namespace ErpSaaSApplication.Tests.Hr;

public class HrServiceTests
{
    private readonly Mock<IDepartmentRepository> _departments = new();
    private readonly Mock<IEmployeeRepository> _employees = new();
    private readonly Mock<ILeaveRequestRepository> _leaves = new();
    private readonly Mock<IPayrollRunRepository> _payroll = new();
    private readonly HrService _svc;
    private static readonly Guid Tenant = Guid.NewGuid();

    public HrServiceTests()
    {
        _svc = new HrService(_departments.Object, _employees.Object, _leaves.Object, _payroll.Object);
    }

    [Fact]
    public async Task CreateEmployeeAsync_rejects_negative_salary()
    {
        await Assert.ThrowsAsync<ArgumentOutOfRangeException>(() =>
            _svc.CreateEmployeeAsync(Tenant, "E1", "Name", -1m));
    }

    [Fact]
    public async Task RequestLeaveAsync_rejects_unknown_employee()
    {
        _employees.Setup(r => r.GetByIdAsync(It.IsAny<Guid>(), Tenant, It.IsAny<CancellationToken>()))
            .ReturnsAsync((Employee?)null);

        await Assert.ThrowsAsync<KeyNotFoundException>(() =>
            _svc.RequestLeaveAsync(Tenant, Guid.NewGuid(), DateTime.Today, DateTime.Today.AddDays(1), "reason"));
    }

    [Fact]
    public async Task ApproveLeaveAsync_blocks_overlapping_approved_leave()
    {
        var emp = Guid.NewGuid();
        var existing = new LeaveRequest(Tenant, emp, new DateTime(2026, 8, 1), new DateTime(2026, 8, 5), "summer");
        existing.Approve();
        var incoming = new LeaveRequest(Tenant, emp, new DateTime(2026, 8, 3), new DateTime(2026, 8, 7), "later");
        _leaves.Setup(r => r.GetByIdAsync(incoming.Id, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(incoming);
        _leaves.Setup(r => r.GetByEmployeeAsync(Tenant, emp, It.IsAny<CancellationToken>()))
            .ReturnsAsync(new List<LeaveRequest> { existing });

        await Assert.ThrowsAsync<InvalidOperationException>(() => _svc.ApproveLeaveAsync(Tenant, incoming.Id));
    }

    [Fact]
    public async Task RunPayrollAsync_sums_salaries()
    {
        var staff = new List<Employee>
        {
            new(Tenant, "E1", "A", 1000m),
            new(Tenant, "E2", "B", 2000m)
        };
        _employees.Setup(r => r.GetAllAsync(Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(staff);
        PayrollRun? saved = null;
        _payroll.Setup(r => r.AddAsync(It.IsAny<PayrollRun>(), It.IsAny<CancellationToken>()))
            .Callback<PayrollRun, CancellationToken>((p, _) => saved = p).Returns(Task.CompletedTask);

        var run = await _svc.RunPayrollAsync(Tenant, 7, 2026);

        Assert.NotNull(saved);
        Assert.Equal(3000m, saved!.TotalPaid);
        Assert.Equal(2, saved.EmployeeCount);
        Assert.Equal(3000m, run.TotalPaid);
    }
}
