namespace ErpSaaSApplication.Hr.Dtos;

public record DepartmentDto(Guid Id, string Name);
public record CreateDepartmentDto(string Name);
public record EmployeeDto(Guid Id, string EmployeeNumber, string FullName, decimal MonthlySalary, Guid? DepartmentId);
public record CreateEmployeeDto(string EmployeeNumber, string FullName, decimal MonthlySalary);
public record LeaveRequestDto(
    Guid Id,
    Guid EmployeeId,
    string EmployeeName,
    DateTime StartDate,
    DateTime EndDate,
    int DaysRequested,
    string Reason,
    string Status,
    DateTime CreatedAt);
public record CreateLeaveDto(Guid EmployeeId, DateTime StartDate, DateTime EndDate, string Reason);
public record PayrollRunDto(Guid Id, int PeriodMonth, int PeriodYear, int EmployeeCount, decimal TotalPaid);

public record HrDashboardDto(
    int TotalEmployees,
    int TotalDepartments,
    int PendingLeaves,
    IReadOnlyList<HrDepartmentCountDto> EmployeesByDepartment,
    IReadOnlyList<HrLeaveBalanceDto> LeaveBalance);

public record HrDepartmentCountDto(string Department, int Count);
public record HrLeaveBalanceDto(Guid EmployeeId, string EmployeeName, int Balance);
