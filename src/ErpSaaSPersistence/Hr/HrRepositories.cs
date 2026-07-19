using Dapper;
using ErpSaaSApplication.Hr;
using ErpSaaSDomain.Hr;
using Microsoft.Data.SqlClient;

namespace ErpSaaSPersistence.Hr;

public class DepartmentRepository : DapperRepository<Department>, IDepartmentRepository
{
    public DepartmentRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Departments";

    protected override Department Map(dynamic r) => new Department(r.TenantId, r.Name)
    {
        Id = r.Id, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Department e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.Departments (Id, TenantId, Name, CreatedAt) VALUES (@Id,@TenantId,@Name,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.Name });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Department e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.Departments SET Name=@Name, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.Name });
}

public class EmployeeRepository : DapperRepository<Employee>, IEmployeeRepository
{
    public EmployeeRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.Employees";

    protected override Employee Map(dynamic r) => new Employee(r.TenantId, r.EmployeeNumber, r.FullName, r.MonthlySalary, r.HireDate)
    {
        Id = r.Id, DepartmentId = r.DepartmentId, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, Employee e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.Employees (Id, TenantId, EmployeeNumber, FullName, DepartmentId, MonthlySalary, HireDate, CreatedAt) VALUES (@Id,@TenantId,@EmployeeNumber,@FullName,@DepartmentId,@MonthlySalary,@HireDate,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.EmployeeNumber, e.FullName, e.DepartmentId, e.MonthlySalary, e.HireDate });

    protected override async Task<int> UpdateAsync(SqlConnection conn, Employee e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.Employees SET FullName=@FullName, DepartmentId=@DepartmentId, MonthlySalary=@MonthlySalary, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.FullName, e.DepartmentId, e.MonthlySalary });
}

public class LeaveRequestRepository : DapperRepository<LeaveRequest>, ILeaveRequestRepository
{
    public LeaveRequestRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.LeaveRequests";

    protected override LeaveRequest Map(dynamic r) => new LeaveRequest(r.TenantId, r.EmployeeId, r.StartDate, r.EndDate, r.Reason)
    {
        Id = r.Id, Status = (LeaveStatus)r.Status, CreatedAt = r.CreatedAt, UpdatedAt = r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, LeaveRequest e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.LeaveRequests (Id, TenantId, EmployeeId, StartDate, EndDate, Reason, Status, CreatedAt) VALUES (@Id,@TenantId,@EmployeeId,@StartDate,@EndDate,@Reason,@Status,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.EmployeeId, e.StartDate, e.EndDate, e.Reason, Status = (int)e.Status });

    protected override async Task<int> UpdateAsync(SqlConnection conn, LeaveRequest e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.LeaveRequests SET Status=@Status, UpdatedAt=SYSUTCDATETIME() WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, Status = (int)e.Status });

    public async Task<IReadOnlyList<LeaveRequest>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default)
    {
        await using var conn = await Db.CreateConnectionAsync(ct);
        var rows = await conn.QueryAsync(
            "SELECT * FROM erp.LeaveRequests WHERE TenantId=@t AND EmployeeId=@e ORDER BY StartDate", new { t = tenantId, e = employeeId });
        return rows.Select(Map).ToList();
    }
}

public class PayrollRunRepository : DapperRepository<PayrollRun>, IPayrollRunRepository
{
    public PayrollRunRepository(IDbConnectionFactory db) : base(db) { }
    protected override string TableName => "erp.PayrollRuns";

    protected override PayrollRun Map(dynamic r) => new PayrollRun(r.TenantId, r.PeriodMonth, r.PeriodYear, r.EmployeeCount, r.TotalPaid)
    {
        Id = r.Id, RunOn = r.RunOn, CreatedAt = r.CreatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, PayrollRun e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "INSERT INTO erp.PayrollRuns (Id, TenantId, PeriodMonth, PeriodYear, EmployeeCount, TotalPaid, RunOn, CreatedAt) VALUES (@Id,@TenantId,@PeriodMonth,@PeriodYear,@EmployeeCount,@TotalPaid,@RunOn,SYSUTCDATETIME())",
            new { e.Id, e.TenantId, e.PeriodMonth, e.PeriodYear, e.EmployeeCount, e.TotalPaid, e.RunOn });

    protected override async Task<int> UpdateAsync(SqlConnection conn, PayrollRun e, CancellationToken ct)
        => await conn.ExecuteAsync(
            "UPDATE erp.PayrollRuns SET TotalPaid=@TotalPaid WHERE Id=@Id AND TenantId=@TenantId",
            new { e.Id, e.TenantId, e.TotalPaid });
}
