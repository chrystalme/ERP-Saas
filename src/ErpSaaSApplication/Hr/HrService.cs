using ErpSaaSDomain.Hr;
using ErpSaaSApplication.Hr.Dtos;

namespace ErpSaaSApplication.Hr;

/// <summary>
/// HR business rules: departments, employees, leave approval (with overlap guard)
/// and a simplified payroll run.
/// </summary>
public class HrService
{
    private readonly IDepartmentRepository _departments;
    private readonly IEmployeeRepository _employees;
    private readonly ILeaveRequestRepository _leaves;
    private readonly IPayrollRunRepository _payroll;

    public HrService(IDepartmentRepository departments, IEmployeeRepository employees,
        ILeaveRequestRepository leaves, IPayrollRunRepository payroll)
    {
        _departments = departments;
        _employees = employees;
        _leaves = leaves;
        _payroll = payroll;
    }

    public async Task<Department> CreateDepartmentAsync(Guid tenantId, string name, CancellationToken ct = default)
    {
        var d = new Department(tenantId, name);
        await _departments.AddAsync(d, ct);
        return d;
    }

    public async Task<Employee> CreateEmployeeAsync(Guid tenantId, string employeeNumber, string fullName, decimal monthlySalary, CancellationToken ct = default)
    {
        if (monthlySalary < 0) throw new ArgumentOutOfRangeException(nameof(monthlySalary));
        var e = new Employee(tenantId, employeeNumber, fullName, monthlySalary);
        await _employees.AddAsync(e, ct);
        return e;
    }

    public async Task<LeaveRequest> RequestLeaveAsync(Guid tenantId, Guid employeeId, DateTime start, DateTime end, string reason, CancellationToken ct = default)
    {
        if (await _employees.GetByIdAsync(employeeId, tenantId, ct) is null)
            throw new KeyNotFoundException("Employee not found for tenant.");
        var leave = new LeaveRequest(tenantId, employeeId, start, end, reason);
        await _leaves.AddAsync(leave, ct);
        return leave;
    }

    public async Task ApproveLeaveAsync(Guid tenantId, Guid leaveId, CancellationToken ct = default)
    {
        var leave = await _leaves.GetByIdAsync(leaveId, tenantId, ct) ?? throw new KeyNotFoundException("Leave request not found.");

        // Overlap guard: no two approved leaves for the same employee may intersect.
        var existing = await _leaves.GetByEmployeeAsync(tenantId, leave.EmployeeId, ct);
        if (existing.Any(l => l.Id != leave.Id && l.Overlaps(leave)))
            throw new InvalidOperationException("Employee already has an approved leave overlapping this period.");

        leave.Approve();
        try
        {
            await _leaves.UpdateAsync(leave, ct);
        }
        catch (Exception ex)
        {
            // Re-throw with more context for debugging
            throw new InvalidOperationException($"Failed to update leave request {leaveId}: {ex.Message}", ex);
        }
    }

    public async Task RejectLeaveAsync(Guid tenantId, Guid leaveId, CancellationToken ct = default)
    {
        var leave = await _leaves.GetByIdAsync(leaveId, tenantId, ct) ?? throw new KeyNotFoundException("Leave request not found.");
        leave.Reject();
        await _leaves.UpdateAsync(leave, ct);
    }

    public async Task<HrDashboardDto> GetDashboardAsync(Guid tenantId, CancellationToken ct = default)
    {
        var employees = await _employees.GetAllAsync(tenantId, ct);
        var departments = await _departments.GetAllAsync(tenantId, ct);
        var leaves = await _leaves.GetAllAsync(tenantId, ct);

        var employeesByDepartment = departments
            .Select(d => new HrDepartmentCountDto(d.Name, employees.Count(e => e.DepartmentId == d.Id)))
            .ToList();

        // Simplify: one year of annual leave per employee, subtract days from approved leaves (capped at 0).
        var leaveBalance = employees
            .Select(e =>
            {
                var approvedDays = leaves
                    .Where(l => l.EmployeeId == e.Id && l.Status == LeaveStatus.Approved)
                    .Sum(l => (int)(l.EndDate - l.StartDate).TotalDays + 1);
                return new HrLeaveBalanceDto(e.Id, e.FullName, Math.Max(0, 20 - approvedDays));
            })
            .ToList();

        return new HrDashboardDto(
            employees.Count,
            departments.Count,
            leaves.Count(l => l.Status == LeaveStatus.Pending),
            employeesByDepartment,
            leaveBalance);
    }

    /// <summary>Runs payroll for the period: sums monthly salaries of all employees.</summary>
    public async Task<PayrollRun> RunPayrollAsync(Guid tenantId, int periodMonth, int periodYear, CancellationToken ct = default)
    {
        var staff = await _employees.GetAllAsync(tenantId, ct);
        var total = staff.Sum(e => e.MonthlySalary);
        var run = new PayrollRun(tenantId, periodMonth, periodYear, staff.Count, total);
        await _payroll.AddAsync(run, ct);
        return run;
    }

    public async Task<IReadOnlyList<Department>> ListDepartmentsAsync(Guid tenantId, CancellationToken ct = default)
        => await _departments.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<Employee>> ListEmployeesAsync(Guid tenantId, CancellationToken ct = default)
        => await _employees.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<LeaveRequest>> ListLeaveRequestsAsync(Guid tenantId, CancellationToken ct = default)
        => await _leaves.GetAllAsync(tenantId, ct);

    public async Task<IReadOnlyList<LeaveRequestDto>> ListLeaveRequestDtosAsync(Guid tenantId, CancellationToken ct = default)
    {
        var leaves = await _leaves.GetAllAsync(tenantId, ct);
        var employees = await _employees.GetAllAsync(tenantId, ct);
        var empName = employees.ToDictionary(e => e.Id, e => e.FullName);

        return leaves
            .OrderBy(l => l.StartDate)
            .Select(l => new LeaveRequestDto(
                l.Id,
                l.EmployeeId,
                empName.TryGetValue(l.EmployeeId, out var name) ? name : "Unknown",
                l.StartDate,
                l.EndDate,
                (int)(l.EndDate - l.StartDate).TotalDays + 1,
                l.Reason,
                l.Status.ToString(),
                l.CreatedAt))
            .ToList();
    }
}
