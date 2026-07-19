using ErpSaaSDomain.Common;
using ErpSaaSDomain.Hr;

namespace ErpSaaSApplication.Hr;

public interface IDepartmentRepository : IRepository<Department> { }
public interface IEmployeeRepository : IRepository<Employee> { }
public interface ILeaveRequestRepository : IRepository<LeaveRequest>
{
    Task<IReadOnlyList<LeaveRequest>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default);
}
public interface IPayrollRunRepository : IRepository<PayrollRun> { }
