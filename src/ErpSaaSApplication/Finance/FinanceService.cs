using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSDomain.Finance;

namespace ErpSaaSApplication.Finance;

/// <summary>
/// Business rules for the Finance module. Holds the double-entry invariant and
/// orchestrates account/journal/invoice workflows. Depends only on repository
/// abstractions — no SQL, no EF.
/// </summary>
public class FinanceService
{
    private readonly IAccountRepository _accounts;
    private readonly IJournalEntryRepository _entries;
    private readonly IInvoiceRepository _invoices;

    public FinanceService(IAccountRepository accounts, IJournalEntryRepository entries, IInvoiceRepository invoices)
    {
        _accounts = accounts;
        _entries = entries;
        _invoices = invoices;
    }

    public async Task<Account> CreateAccountAsync(Guid tenantId, string code, string name, AccountType type, string currencyCode = "USD", CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(code)) throw new ArgumentException("Code is required.", nameof(code));
        var existing = await _accounts.GetByCodeAsync(tenantId, code, ct);
        if (existing is not null)
            throw new InvalidOperationException($"Account with code '{code}' already exists.");
        var account = new Account(tenantId, code, name, type, currencyCode);
        await _accounts.AddAsync(account, ct);
        return account;
    }

    public async Task<IReadOnlyList<Account>> ListAccountsAsync(Guid tenantId, CancellationToken ct = default)
        => await _accounts.GetAllAsync(tenantId, ct);

    public async Task<JournalEntry> PostJournalEntryAsync(Guid tenantId, string reference, string description,
        IEnumerable<JournalLineDto> lines, DateTime? entryDate = null, string currencyCode = "USD", decimal exchangeRate = 1.0m, CancellationToken ct = default)
    {
        var entry = new JournalEntry(tenantId, reference, description, entryDate, currencyCode, exchangeRate);
        foreach (var l in lines)
        {
            var side = Enum.Parse<LineSide>(l.Side, true);
            entry.AddLine(l.AccountId, l.Amount, side);
        }

        if (!entry.IsBalanced())
            throw new InvalidOperationException("Journal entry is not balanced: total debits must equal total credits.");

        foreach (var l in entry.Lines)
        {
            var acct = await _accounts.GetByIdAsync(l.AccountId, tenantId, ct);
            if (acct is null)
                throw new InvalidOperationException($"Account {l.AccountId} does not exist for this tenant.");
        }

        entry.Post();
        await _entries.AddAsync(entry, ct);
        return entry;
    }

    public async Task<IReadOnlyList<JournalEntry>> ListPostedEntriesAsync(Guid tenantId, CancellationToken ct = default)
        => await _entries.GetPostedAsync(tenantId, ct);

    public async Task<IReadOnlyList<JournalEntry>> ListDraftEntriesAsync(Guid tenantId, CancellationToken ct = default)
        => await _entries.GetDraftsAsync(tenantId, ct);

    public async Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default)
        => await _entries.GetMonthlyAggregatesAsync(tenantId, ct);

    public async Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, DateTime fromDate, DateTime toDate, CancellationToken ct = default)
        => await _entries.GetMonthlyAggregatesAsync(tenantId, fromDate, toDate, ct);

    public async Task<Invoice> CreateInvoiceAsync(Guid tenantId, string invoiceNumber, decimal amount, Guid? partyId = null, string currencyCode = "USD", decimal exchangeRate = 1.0m, CancellationToken ct = default)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount), "Amount must be positive.");
        var invoice = new Invoice(tenantId, invoiceNumber, amount, partyId, currencyCode, exchangeRate);
        await _invoices.AddAsync(invoice, ct);
        return invoice;
    }

    public async Task MarkInvoicePaidAsync(Guid tenantId, Guid id, CancellationToken ct = default)
    {
        var invoice = await _invoices.GetByIdAsync(id, tenantId, ct)
            ?? throw new KeyNotFoundException("Invoice not found.");
        invoice.MarkPaid();
        await _invoices.UpdateAsync(invoice, ct);
    }

    public async Task<IReadOnlyList<Invoice>> ListInvoicesAsync(Guid tenantId, CancellationToken ct = default)
        => await _invoices.GetAllAsync(tenantId, ct);

    // Dashboard methods
    public async Task<FinanceDashboardDto> GetDashboardAsync(Guid tenantId, CancellationToken ct = default)
    {
        var kpisTask = GetKpisAsync(tenantId, ct);
        var monthlyPnLTask = GetMonthlyPnLAsync(tenantId, ct);
        var expenseBreakdownTask = GetExpenseBreakdownAsync(tenantId, ct);
        var agedPayablesTask = GetAgedPayablesAsync(tenantId, ct);
        var agedReceivablesTask = GetAgedReceivablesAsync(tenantId, ct);
        var overdueInvoicesTask = GetOverdueInvoicesAsync(tenantId, ct);
        var pendingApprovalsTask = GetPendingApprovalsAsync(tenantId, ct);

        await Task.WhenAll(kpisTask, monthlyPnLTask, expenseBreakdownTask, agedPayablesTask, agedReceivablesTask, overdueInvoicesTask, pendingApprovalsTask);

        return new FinanceDashboardDto(
            await kpisTask,
            await monthlyPnLTask,
            await expenseBreakdownTask,
            await agedPayablesTask,
            await agedReceivablesTask,
            await overdueInvoicesTask,
            await pendingApprovalsTask
        );
    }

    private async Task<FinanceKpisDto> GetKpisAsync(Guid tenantId, CancellationToken ct)
    {
        var cashPosition = await _accounts.GetCashPositionAsync(tenantId, ct);
        var invoices = await _invoices.GetAllAsync(tenantId, ct);
        var openInvoices = invoices.Where(i => i.Status == InvoiceStatus.Open).ToList();
        var draftEntries = await _entries.GetDraftsAsync(tenantId, ct);

        var totalReceivables = openInvoices.Where(i => i.PartyId.HasValue).Sum(i => i.AmountBaseCurrency);
        var totalPayables = openInvoices.Where(i => !i.PartyId.HasValue).Sum(i => i.AmountBaseCurrency);
        
        var now = DateTime.UtcNow;
        var monthlyAggregates = await _entries.GetMonthlyAggregatesAsync(tenantId, new DateTime(now.Year, 1, 1), now, ct);
        var pnlYtd = monthlyAggregates.Sum(m => m.Revenue - m.Expense);

        return new FinanceKpisDto(
            cashPosition,
            totalReceivables,
            totalPayables,
            pnlYtd,
            draftEntries.Count,
            openInvoices.Count
        );
    }

    private async Task<IReadOnlyList<Finance.Dtos.MonthlyPnLDto>> GetMonthlyPnLAsync(Guid tenantId, CancellationToken ct)
        {
            var aggregates = await _entries.GetMonthlyAggregatesAsync(tenantId, ct);
            return aggregates.Select(a => new Finance.Dtos.MonthlyPnLDto(
                $"{a.Year}-{a.Month:D2}", a.Revenue, a.Expense, a.Revenue - a.Expense)).ToList();
        }

    private async Task<IReadOnlyList<ExpenseBreakdownDto>> GetExpenseBreakdownAsync(Guid tenantId, CancellationToken ct)
    {
        var topExpenses = await _entries.GetTopExpenseAccountsAsync(tenantId, 10, null, null, ct);
        var total = topExpenses.Sum(e => e.TotalAmount);
        return topExpenses.Select(e => new ExpenseBreakdownDto(
            e.AccountCode, e.AccountName, e.TotalAmount, total > 0 ? (e.TotalAmount / total) * 100 : 0
        )).ToList();
    }

    public async Task<IReadOnlyList<ExpenseBreakdownDto>> GetTopExpensesAsync(Guid tenantId, CancellationToken ct = default)
        => await GetExpenseBreakdownAsync(tenantId, ct);

    private async Task<IReadOnlyList<AgedPayablesDto>> GetAgedPayablesAsync(Guid tenantId, CancellationToken ct)
    {
        var aged = await _invoices.GetAgedPayablesAsync(tenantId, ct);
        var buckets = new Dictionary<string, (decimal Amount, int Count)>
        {
            ["0-30"] = (0, 0), ["31-60"] = (0, 0), ["61-90"] = (0, 0), ["90+"] = (0, 0)
        };
        
        foreach (var a in aged)
        {
            var key = a.Bucket;
            buckets[key] = (buckets[key].Amount + a.AmountBaseCurrency, buckets[key].Count + 1);
        }

        return buckets.Select(kvp => new AgedPayablesDto(kvp.Key, kvp.Value.Amount, kvp.Value.Count)).ToList();
    }

    private async Task<IReadOnlyList<AgedReceivablesDto>> GetAgedReceivablesAsync(Guid tenantId, CancellationToken ct)
    {
        var aged = await _invoices.GetAgedReceivablesAsync(tenantId, ct);
        var buckets = new Dictionary<string, (decimal Amount, int Count)>
        {
            ["0-30"] = (0, 0), ["31-60"] = (0, 0), ["61-90"] = (0, 0), ["90+"] = (0, 0)
        };
        
        foreach (var a in aged)
        {
            var key = a.Bucket;
            buckets[key] = (buckets[key].Amount + a.AmountBaseCurrency, buckets[key].Count + 1);
        }

        return buckets.Select(kvp => new AgedReceivablesDto(kvp.Key, kvp.Value.Amount, kvp.Value.Count)).ToList();
    }

    private async Task<IReadOnlyList<OverdueInvoiceDto>> GetOverdueInvoicesAsync(Guid tenantId, CancellationToken ct)
    {
        var overdue = await _invoices.GetOverdueAsync(tenantId, ct);
        return overdue.Select(i => new OverdueInvoiceDto(
            i.Id, i.InvoiceNumber, i.IssuedOn, i.IssuedOn.AddDays(30), 
            (int)(DateTime.UtcNow - i.IssuedOn.AddDays(30)).TotalDays,
            i.Amount, i.AmountBaseCurrency, i.CurrencyCode, "Party"
        )).ToList();
    }

    private async Task<IReadOnlyList<PendingApprovalDto>> GetPendingApprovalsAsync(Guid tenantId, CancellationToken ct)
    {
        var drafts = await _entries.GetDraftsAsync(tenantId, ct);
        var openInvoices = (await _invoices.GetByStatusAsync(tenantId, InvoiceStatus.Open, ct)).ToList();
        
        var result = new List<PendingApprovalDto>();
        result.AddRange(drafts.Select(e => new PendingApprovalDto(
            "JournalEntry", e.Id, e.Reference, e.Description, e.CreatedAt, 
            e.Lines.Sum(l => l.Amount), e.CurrencyCode)));
        result.AddRange(openInvoices.Select(i => new PendingApprovalDto(
            "Invoice", i.Id, i.InvoiceNumber, $"Invoice {i.InvoiceNumber} - {i.Amount} {i.CurrencyCode}", 
            i.CreatedAt, i.Amount, i.CurrencyCode)));
        
        return result.OrderByDescending(x => x.CreatedAt).ToList();
    }
}