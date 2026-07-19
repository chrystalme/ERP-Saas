namespace ErpSaaSApplication.Hr.Dtos;

public record DepartmentDto(Guid Id, string Name);
public record CreateDepartmentDto(string Name);
public record EmployeeDto(Guid Id, string EmployeeNumber, string FullName, decimal MonthlySalary, Guid? DepartmentId);
public record CreateEmployeeDto(string EmployeeNumber, string FullName, decimal MonthlySalary);
public record LeaveRequestDto(Guid Id, Guid EmployeeId, DateTime StartDate, DateTime EndDate, string Reason, string Status);
public record CreateLeaveDto(Guid EmployeeId, DateTime StartDate, DateTime EndDate, string Reason);
public record PayrollRunDto(Guid Id, int PeriodMonth, int PeriodYear, int EmployeeCount, decimal TotalPaid);
