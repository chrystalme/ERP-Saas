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

    public async Task<Account> CreateAccountAsync(Guid tenantId, string code, string name, AccountType type, CancellationToken ct = default)
    {
        if (string.IsNullOrWhiteSpace(code)) throw new ArgumentException("Code is required.", nameof(code));
        var existing = await _accounts.GetByCodeAsync(tenantId, code, ct);
        if (existing is not null)
            throw new InvalidOperationException($"Account with code '{code}' already exists.");
        var account = new Account(tenantId, code, name, type);
        await _accounts.AddAsync(account, ct);
        return account;
    }

    public async Task<IReadOnlyList<Account>> ListAccountsAsync(Guid tenantId, CancellationToken ct = default)
        => await _accounts.GetAllAsync(tenantId, ct);

    public async Task<JournalEntry> PostJournalEntryAsync(Guid tenantId, string reference, string description,
        IEnumerable<JournalLineDto> lines, DateTime? entryDate = null, CancellationToken ct = default)
    {
        var entry = new JournalEntry(tenantId, reference, description, entryDate);
        foreach (var l in lines)
        {
            var side = Enum.Parse<LineSide>(l.Side, true);
            entry.AddLine(l.AccountId, l.Amount, side);
        }

        if (!entry.IsBalanced())
            throw new InvalidOperationException("Journal entry is not balanced: total debits must equal total credits.");

        // Verify every referenced account belongs to this tenant.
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

    public async Task<IReadOnlyList<MonthlyAggregate>> GetMonthlyAggregatesAsync(Guid tenantId, CancellationToken ct = default)
        => await _entries.GetMonthlyAggregatesAsync(tenantId, ct);

    public async Task<Invoice> CreateInvoiceAsync(Guid tenantId, string invoiceNumber, decimal amount, Guid? partyId = null, CancellationToken ct = default)
    {
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount), "Amount must be positive.");
        var invoice = new Invoice(tenantId, invoiceNumber, amount, partyId);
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
}
