using ErpSaaSDomain.Common;

namespace ErpSaaSDomain.Hr;

public class Department : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string Name { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Department() { }

    public Department(Guid tenantId, string name)
    {
        TenantId = tenantId;
        Name = name;
        CreatedAt = DateTime.UtcNow;
    }

    public void Rename(string name)
    {
        Name = name;
        UpdatedAt = DateTime.UtcNow;
    }
}

public class Employee : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string EmployeeNumber { get; internal set; }
    public string FullName { get; internal set; }
    public Guid? DepartmentId { get; internal set; }
    public decimal MonthlySalary { get; internal set; }
    public DateTime HireDate { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Employee() { }

    public Employee(Guid tenantId, string employeeNumber, string fullName, decimal monthlySalary, DateTime? hireDate = null)
    {
        TenantId = tenantId;
        EmployeeNumber = employeeNumber;
        FullName = fullName;
        MonthlySalary = monthlySalary;
        HireDate = hireDate ?? DateTime.UtcNow;
        CreatedAt = DateTime.UtcNow;
    }

    public void AssignDepartment(Guid departmentId) { DepartmentId = departmentId; UpdatedAt = DateTime.UtcNow; }
    public void UpdateSalary(decimal monthlySalary) { MonthlySalary = monthlySalary; UpdatedAt = DateTime.UtcNow; }
}

public class LeaveRequest : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public Guid EmployeeId { get; internal set; }
    public DateTime StartDate { get; internal set; }
    public DateTime EndDate { get; internal set; }
    public string Reason { get; internal set; }
    public LeaveStatus Status { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal LeaveRequest() { }

    public LeaveRequest(Guid tenantId, Guid employeeId, DateTime startDate, DateTime endDate, string reason)
    {
        if (endDate < startDate)
            throw new ArgumentException("End date cannot precede start date.", nameof(endDate));
        TenantId = tenantId;
        EmployeeId = employeeId;
        StartDate = startDate;
        EndDate = endDate;
        Reason = reason;
        Status = LeaveStatus.Pending;
        CreatedAt = DateTime.UtcNow;
    }

    public void Approve() { Status = LeaveStatus.Approved; UpdatedAt = DateTime.UtcNow; }
    public void Reject() { Status = LeaveStatus.Rejected; UpdatedAt = DateTime.UtcNow; }

    public bool Overlaps(LeaveRequest other)
        => EmployeeId == other.EmployeeId
           && Status == LeaveStatus.Approved
           && StartDate <= other.EndDate && other.StartDate <= EndDate;
}

public enum LeaveStatus { Pending = 0, Approved = 1, Rejected = 2 }

/// <summary>Simplified payroll run: sums monthly salaries for the period.</summary>
public class PayrollRun : Entity, ITenantScoped
{
    public Guid TenantId { get; internal set; }
    public int PeriodMonth { get; internal set; }
    public int PeriodYear { get; internal set; }
    public int EmployeeCount { get; internal set; }
    public decimal TotalPaid { get; internal set; }
    public DateTime RunOn { get; internal set; }
    public DateTime CreatedAt { get; internal set; }

    internal PayrollRun() { }

    public PayrollRun(Guid tenantId, int periodMonth, int periodYear, int employeeCount, decimal totalPaid)
    {
        TenantId = tenantId;
        PeriodMonth = periodMonth;
        PeriodYear = periodYear;
        EmployeeCount = employeeCount;
        TotalPaid = totalPaid;
        RunOn = DateTime.UtcNow;
        CreatedAt = DateTime.UtcNow;
    }
}
