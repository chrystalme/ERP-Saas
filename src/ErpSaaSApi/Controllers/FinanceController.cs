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
    private readonly IHttpContextAccessor _ctx;

    public FinanceController(FinanceService finance, IHttpContextAccessor ctx)
    {
        _finance = finance;
        _ctx = ctx;
    }

    private Guid TenantId => Guid.Parse(_ctx.HttpContext!.User.FindFirst("tenant_id")!.Value);

    [HttpPost("accounts")]
    public async Task<IActionResult> CreateAccount(CreateAccountDto dto, CancellationToken ct)
    {
        var acc = await _finance.CreateAccountAsync(TenantId, dto.Code, dto.Name, Enum.Parse<AccountType>(dto.Type, true), dto.CurrencyCode, ct);
        return CreatedAtAction(nameof(ListAccounts), new { id = acc.Id }, acc);
    }

    [HttpGet("accounts")]
    public async Task<IActionResult> ListAccounts(CancellationToken ct)
        => Ok(await _finance.ListAccountsAsync(TenantId, ct));

    [HttpPost("journal-entries")]
    public async Task<IActionResult> PostJournal(CreateJournalEntryDto dto, CancellationToken ct)
    {
        var entry = await _finance.PostJournalEntryAsync(TenantId, dto.Reference, dto.Description, dto.Lines, null, dto.CurrencyCode, dto.ExchangeRate, ct);
        return CreatedAtAction(nameof(ListPostedEntries), new { id = entry.Id }, entry);
    }

    [HttpGet("journal-entries")]
    public async Task<IActionResult> ListAllEntries(CancellationToken ct)
        => Ok(await _finance.ListPostedEntriesAsync(TenantId, ct));

    [HttpGet("journal-entries/posted")]
    public async Task<IActionResult> ListPostedEntries(CancellationToken ct)
        => Ok(await _finance.ListPostedEntriesAsync(TenantId, ct));

    [HttpGet("journal-entries/drafts")]
    public async Task<IActionResult> ListDraftEntries(CancellationToken ct)
        => Ok(await _finance.ListDraftEntriesAsync(TenantId, ct));

    [HttpPost("invoices")]
    public async Task<IActionResult> CreateInvoice(CreateInvoiceDto dto, CancellationToken ct)
    {
        var inv = await _finance.CreateInvoiceAsync(TenantId, dto.InvoiceNumber, dto.Amount, dto.PartyId, dto.CurrencyCode, dto.ExchangeRate, ct);
        return CreatedAtAction(nameof(ListInvoices), new { id = inv.Id }, inv);
    }

    [HttpGet("invoices")]
    public async Task<IActionResult> ListInvoices(CancellationToken ct)
        => Ok(await _finance.ListInvoicesAsync(TenantId, ct));

    [HttpPost("invoices/{id:guid}/pay")]
    public async Task<IActionResult> PayInvoice(Guid id, CancellationToken ct)
    {
        await _finance.MarkInvoicePaidAsync(TenantId, id, ct);
        return NoContent();
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
        => Ok(await _finance.GetDashboardAsync(TenantId, ct));
}