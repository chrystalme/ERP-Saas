using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSDomain.Finance;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/finance")]
[Authorize]
public class FinanceController : ControllerBase
{
    private readonly FinanceService _finance;
    private readonly ExpenseClaimService _expenseClaims;
    private readonly IHttpContextAccessor _ctx;

    public FinanceController(FinanceService finance, ExpenseClaimService expenseClaims, IHttpContextAccessor ctx)
    {
        _finance = finance;
        _expenseClaims = expenseClaims;
        _ctx = ctx;
    }

    private Guid TenantId => Guid.Parse(_ctx.HttpContext!.User.FindFirst("tenant_id")!.Value);

    // The current user's linked employee, when present. Not every role (e.g. a
    // tenant Admin) has an employee_id claim, so this is genuinely optional.
    private Guid? EmployeeId
    {
        get
        {
            var claim = _ctx.HttpContext!.User.FindFirst("employee_id")?.Value;
            return string.IsNullOrEmpty(claim) ? (Guid?)null : Guid.Parse(claim);
        }
    }

    [HttpPost("accounts")]
    [Authorize(Policy = "FinanceAdmin")]
    public async Task<IActionResult> CreateAccount(CreateAccountDto dto, CancellationToken ct)
    {
        var acc = await _finance.CreateAccountAsync(TenantId, dto.Code, dto.Name, Enum.Parse<AccountType>(dto.Type, true), dto.CurrencyCode, ct);
        return CreatedAtAction(nameof(ListAccounts), new { id = acc.Id }, acc);
    }

    [HttpGet("accounts")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> ListAccounts(CancellationToken ct)
        => Ok(await _finance.ListAccountsAsync(TenantId, ct));

    [HttpPost("journal-entries")]
    [Authorize(Policy = "FinanceAdmin")]
    public async Task<IActionResult> PostJournal(CreateJournalEntryDto dto, CancellationToken ct)
    {
        var entry = await _finance.PostJournalEntryAsync(TenantId, dto.Reference, dto.Description, dto.Lines, null, dto.CurrencyCode, dto.ExchangeRate, ct);
        return CreatedAtAction(nameof(ListPostedEntries), new { id = entry.Id }, entry);
    }

    [HttpGet("journal-entries")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> ListAllEntries(CancellationToken ct)
        => Ok(await _finance.ListPostedEntriesAsync(TenantId, ct));

    [HttpGet("journal-entries/posted")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> ListPostedEntries(CancellationToken ct)
        => Ok(await _finance.ListPostedEntriesAsync(TenantId, ct));

    [HttpGet("journal-entries/drafts")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> ListDraftEntries(CancellationToken ct)
        => Ok(await _finance.ListDraftEntriesAsync(TenantId, ct));

    [HttpGet("monthly-aggregates")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> GetMonthlyAggregates(CancellationToken ct)
        => Ok(await _finance.GetMonthlyAggregatesAsync(TenantId, ct));

    [HttpPost("invoices")]
    [Authorize(Policy = "FinanceAdmin")]
    public async Task<IActionResult> CreateInvoice(CreateInvoiceDto dto, CancellationToken ct)
    {
        var inv = await _finance.CreateInvoiceAsync(TenantId, dto.InvoiceNumber, dto.Amount, dto.PartyId, dto.CurrencyCode, dto.ExchangeRate, ct);
        return CreatedAtAction(nameof(ListInvoices), new { id = inv.Id }, inv);
    }

    [HttpGet("invoices")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> ListInvoices(CancellationToken ct)
        => Ok(await _finance.ListInvoicesAsync(TenantId, ct));

    [HttpPost("invoices/{id:guid}/pay")]
    [Authorize(Policy = "FinanceAdmin")]
    public async Task<IActionResult> PayInvoice(Guid id, CancellationToken ct)
    {
        await _finance.MarkInvoicePaidAsync(TenantId, id, ct);
        return NoContent();
    }

    [HttpGet("dashboard")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
        => Ok(await _finance.GetDashboardAsync(TenantId, ct));

    // Expense Claims
    [HttpPost("expense-claims")]
    [Authorize(Policy = "Employee")]
    public async Task<IActionResult> CreateExpenseClaim(CreateExpenseClaimDto dto, CancellationToken ct)
    {
        // Auto-set employee ID from current user's linked employee.
        if (!EmployeeId.HasValue)
            return BadRequest(new { error = "Your account is not linked to an employee, so you cannot submit an expense claim." });

        var claim = await _expenseClaims.CreateAsync(TenantId, EmployeeId.Value, dto.ClaimDate, dto.Description, dto.CurrencyCode, dto.ExchangeRate, ct);
        return CreatedAtAction(nameof(GetExpenseClaim), new { id = claim.Id }, claim);
    }

    [HttpGet("expense-claims")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> ListExpenseClaims([FromQuery] string? status, CancellationToken ct)
    {
        var claims = await _expenseClaims.ListAsync(TenantId,
            string.IsNullOrEmpty(status) ? null : Enum.Parse<ExpenseClaimStatus>(status, true), ct);
        return Ok(claims);
    }

    [HttpGet("expense-claims/summary")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> GetExpenseClaimsSummary(CancellationToken ct)
        => Ok(await _expenseClaims.GetSummaryAsync(TenantId, ct));

    [HttpGet("expense-claims/employee")]
    [Authorize(Policy = "Employee")]
    public async Task<IActionResult> GetMyExpenseClaims(CancellationToken ct)
    {
        if (!EmployeeId.HasValue)
            return Ok(Array.Empty<ExpenseClaimDto>());

        var claims = await _expenseClaims.GetByEmployeeAsync(TenantId, EmployeeId.Value, ct);
        return Ok(claims);
    }

    [HttpGet("expense-claims/{id:guid}")]
    [Authorize(Policy = "FinanceView")]
    public async Task<IActionResult> GetExpenseClaim(Guid id, CancellationToken ct)
    {
        var claim = await _expenseClaims.GetByIdAsync(TenantId, id, ct);
        return claim == null ? NotFound() : Ok(claim);
    }

    [HttpPut("expense-claims/{id:guid}")]
    [Authorize(Policy = "Employee")]
    public async Task<IActionResult> UpdateExpenseClaim(Guid id, UpdateExpenseClaimDto dto, CancellationToken ct)
    {
        var claim = await _expenseClaims.UpdateAsync(TenantId, id, dto, ct);
        return Ok(claim);
    }

    [HttpPost("expense-claims/{id:guid}/lines")]
    [Authorize(Policy = "Employee")]
    public async Task<IActionResult> AddExpenseClaimLine(Guid id, [FromBody] AddExpenseClaimLineDto dto, CancellationToken ct)
    {
        var line = await _expenseClaims.AddLineAsync(TenantId, id, dto, ct);
        return CreatedAtAction(nameof(GetExpenseClaim), new { id }, line);
    }

    [HttpPost("expense-claims/{id:guid}/submit")]
    [Authorize(Policy = "Employee")]
    public async Task<IActionResult> SubmitExpenseClaim(Guid id, CancellationToken ct)
    {
        var claim = await _expenseClaims.SubmitAsync(TenantId, id, ct);
        return Ok(claim);
    }

    [HttpPost("expense-claims/{id:guid}/approve")]
    [Authorize(Policy = "FinanceApprover")]
    public async Task<IActionResult> ApproveExpenseClaim(Guid id, CancellationToken ct)
    {
        var claim = await _expenseClaims.ApproveAsync(TenantId, id, EmployeeId, ct);
        return Ok(claim);
    }

    [HttpPost("expense-claims/{id:guid}/reject")]
    [Authorize(Policy = "FinanceApprover")]
    public async Task<IActionResult> RejectExpenseClaim(Guid id, RejectExpenseClaimDto dto, CancellationToken ct)
    {
        var claim = await _expenseClaims.RejectAsync(TenantId, id, dto.Reason, ct);
        return Ok(claim);
    }

    [HttpPost("expense-claims/{id:guid}/ask-details")]
    [Authorize(Policy = "FinanceApprover")]
    public async Task<IActionResult> AskForDetails(Guid id, [FromBody] AskForDetailsDto dto, CancellationToken ct)
    {
        var claim = await _expenseClaims.AskForDetailsAsync(TenantId, id, dto.DetailsRequest, ct);
        return Ok(claim);
    }

    [HttpPost("expense-claims/{id:guid}/pay")]
    [Authorize(Policy = "FinanceApprover")]
    public async Task<IActionResult> PayExpenseClaim(Guid id, CancellationToken ct)
    {
        var claim = await _expenseClaims.PayAsync(TenantId, id, ct);
        return Ok(claim);
    }
}