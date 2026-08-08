using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Hr.Dtos;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/hr")]
[Authorize]
public class HrController : ControllerBase
{
    private readonly HrService _hr;
    private readonly IHttpContextAccessor _ctx;

    public HrController(HrService hr, IHttpContextAccessor ctx)
    {
        _hr = hr;
        _ctx = ctx;
    }

    private Guid TenantId => Guid.Parse(_ctx.HttpContext!.User.FindFirst("tenant_id")!.Value);

    [HttpPost("departments")]
    public async Task<IActionResult> CreateDepartment(CreateDepartmentDto dto, CancellationToken ct)
    {
        var d = await _hr.CreateDepartmentAsync(TenantId, dto.Name, ct);
        return CreatedAtAction(nameof(CreateDepartment), new { id = d.Id }, d);
    }

    [HttpGet("departments")]
    public async Task<IActionResult> ListDepartments(CancellationToken ct)
        => Ok(await _hr.ListDepartmentsAsync(TenantId, ct));

    [HttpPost("employees")]
    public async Task<IActionResult> CreateEmployee(CreateEmployeeDto dto, CancellationToken ct)
    {
        var e = await _hr.CreateEmployeeAsync(TenantId, dto.EmployeeNumber, dto.FullName, dto.MonthlySalary, ct);
        return CreatedAtAction(nameof(CreateEmployee), new { id = e.Id }, e);
    }

    [HttpGet("employees")]
    public async Task<IActionResult> ListEmployees(CancellationToken ct)
        => Ok(await _hr.ListEmployeesAsync(TenantId, ct));

    [HttpPost("leave-requests")]
    public async Task<IActionResult> RequestLeave(CreateLeaveDto dto, CancellationToken ct)
    {
        var l = await _hr.RequestLeaveAsync(TenantId, dto.EmployeeId, dto.StartDate, dto.EndDate, dto.Reason, ct);
        return CreatedAtAction(nameof(ListLeaveRequests), new { id = l.Id }, l);
    }

    [HttpGet("leave-requests")]
    public async Task<IActionResult> ListLeaveRequests(CancellationToken ct)
        => Ok(await _hr.ListLeaveRequestDtosAsync(TenantId, ct));

    [HttpPost("leave-requests/{id:guid}/approve")]
    public async Task<IActionResult> ApproveLeave(Guid id, CancellationToken ct)
    {
        await _hr.ApproveLeaveAsync(TenantId, id, ct);
        return NoContent();
    }

    [HttpPost("leave-requests/{id:guid}/reject")]
    public async Task<IActionResult> RejectLeave(Guid id, CancellationToken ct)
    {
        await _hr.RejectLeaveAsync(TenantId, id, ct);
        return NoContent();
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> Dashboard(CancellationToken ct)
        => Ok(await _hr.GetDashboardAsync(TenantId, ct));

    [HttpPost("payroll-runs")]
    public async Task<IActionResult> RunPayroll([FromQuery] int month, [FromQuery] int year, CancellationToken ct)
    {
        var run = await _hr.RunPayrollAsync(TenantId, month, year, ct);
        return CreatedAtAction(nameof(RunPayroll), new { id = run.Id }, run);
    }
}
