using ErpSaaSDomain.Common;

namespace ErpSaaSDomain.Finance;

/// <summary>
/// A ledger account in the chart of accounts.
/// </summary>
public class Account : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string Code { get; internal set; }
    public string Name { get; internal set; }
    public AccountType Type { get; internal set; }
    public string CurrencyCode { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Account() { }

    public Account(Guid tenantId, string code, string name, AccountType type, string currencyCode = "USD")
    {
        TenantId = tenantId;
        Code = code;
        Name = name;
        Type = type;
        CurrencyCode = currencyCode;
        CreatedAt = DateTime.UtcNow;
    }

    public void Rename(string name)
    {
        Name = name;
        UpdatedAt = DateTime.UtcNow;
    }
}

public enum AccountType
{
    Asset = 0,
    Liability = 1,
    Equity = 2,
    Revenue = 3,
    Expense = 4
}

/// <summary>
/// A journal entry groups balanced debit/credit lines (double-entry accounting).
/// </summary>
public class JournalEntry : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public DateTime EntryDate { get; internal set; }
    public string Reference { get; internal set; }
    public string Description { get; internal set; }
    public string CurrencyCode { get; internal set; }
    public decimal ExchangeRate { get; internal set; }
    public JournalStatus Status { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }
    public IReadOnlyList<JournalLine> Lines => _lines.AsReadOnly();

    private readonly List<JournalLine> _lines = new();

    internal JournalEntry() { }

    public JournalEntry(Guid tenantId, string reference, string description, DateTime? entryDate = null, string currencyCode = "USD", decimal exchangeRate = 1.0m)
    {
        TenantId = tenantId;
        Reference = reference;
        Description = description;
        EntryDate = entryDate ?? DateTime.UtcNow;
        CurrencyCode = currencyCode;
        ExchangeRate = exchangeRate;
        Status = JournalStatus.Draft;
        CreatedAt = DateTime.UtcNow;
    }

    public void AddLine(Guid accountId, decimal amount, LineSide side)
    {
        if (Status == JournalStatus.Posted)
            throw new InvalidOperationException("Cannot modify a posted journal entry.");
        _lines.Add(new JournalLine(Id, accountId, amount, side));
        UpdatedAt = DateTime.UtcNow;
    }

    /// <summary>Returns true when total debits equal total credits.</summary>
    public bool IsBalanced()
    {
        var debits = _lines.Where(l => l.Side == LineSide.Debit).Sum(l => l.Amount);
        var credits = _lines.Where(l => l.Side == LineSide.Credit).Sum(l => l.Amount);
        return debits == credits;
    }

    /// <summary>Hydration path used by the persistence layer to re-attach lines
    /// when loading a posted entry (bypasses the posted-guard).</summary>
    internal void HydrateLine(Guid accountId, decimal amount, LineSide side)
        => _lines.Add(new JournalLine(Id, accountId, amount, side));

    public void Post()
    {
        if (Status == JournalStatus.Posted) return;
        if (!IsBalanced())
            throw new InvalidOperationException("Journal entry is not balanced; debits must equal credits.");
        if (!_lines.Any())
            throw new InvalidOperationException("Cannot post a journal entry with no lines.");
        Status = JournalStatus.Posted;
        UpdatedAt = DateTime.UtcNow;
    }
}

public class JournalLine : Entity
{
    public Guid JournalEntryId { get; internal set; }
    public Guid AccountId { get; internal set; }
    public decimal Amount { get; internal set; }
    public LineSide Side { get; internal set; }

    internal JournalLine() { }

    public JournalLine(Guid journalEntryId, Guid accountId, decimal amount, LineSide side)
    {
        JournalEntryId = journalEntryId;
        AccountId = accountId;
        if (amount <= 0) throw new ArgumentOutOfRangeException(nameof(amount), "Amount must be positive.");
        Amount = amount;
        Side = side;
    }
}

public enum LineSide { Debit = 0, Credit = 1 }
public enum JournalStatus { Draft = 0, Posted = 1 }

/// <summary>
/// A customer/supplier invoice (simplified). Status drives the workflow.
/// </summary>
public class Invoice : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public string InvoiceNumber { get; internal set; }
    public Guid? PartyId { get; internal set; }
    public decimal Amount { get; internal set; }
    public string CurrencyCode { get; internal set; }
    public decimal ExchangeRate { get; internal set; }
    public DateTime IssuedOn { get; internal set; }
    public InvoiceStatus Status { get; internal set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; internal set; }

    internal Invoice() { }

    public Invoice(Guid tenantId, string invoiceNumber, decimal amount, Guid? partyId = null, string currencyCode = "USD", decimal exchangeRate = 1.0m)
    {
        TenantId = tenantId;
        InvoiceNumber = invoiceNumber;
        Amount = amount;
        PartyId = partyId;
        CurrencyCode = currencyCode;
        ExchangeRate = exchangeRate;
        IssuedOn = DateTime.UtcNow;
        Status = InvoiceStatus.Open;
        CreatedAt = DateTime.UtcNow;
    }

    public decimal AmountBaseCurrency => Amount * ExchangeRate;

    public void MarkPaid()
    {
        if (Status == InvoiceStatus.Paid) return;
        Status = InvoiceStatus.Paid;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Void()
    {
        Status = InvoiceStatus.Void;
        UpdatedAt = DateTime.UtcNow;
    }
}

public enum InvoiceStatus { Open = 0, Paid = 1, Void = 2 }
