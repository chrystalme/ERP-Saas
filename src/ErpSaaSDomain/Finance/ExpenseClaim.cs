using ErpSaaSDomain.Common;

namespace ErpSaaSDomain.Finance;

public class ExpenseClaim : Entity, ITenantScoped, IAuditable
{
    public Guid TenantId { get; internal set; }
    public Guid EmployeeId { get; internal set; }
    public string ClaimNumber { get; set; }
    public DateTime ClaimDate { get; internal set; }
    public string Description { get; set; }
    public decimal TotalAmount { get; internal set; }
    public string CurrencyCode { get; set; }
    public decimal ExchangeRate { get; internal set; }
    public ExpenseClaimStatus Status { get; internal set; }
    public Guid? ApprovedById { get; internal set; }
    public DateTime? ApprovedAt { get; internal set; }
    public string? RejectionReason { get; set; }
    public DateTime CreatedAt { get; internal set; }
    public DateTime? UpdatedAt { get; set; }
    public IReadOnlyList<ExpenseClaimLine> Lines => _lines.AsReadOnly();

    private readonly List<ExpenseClaimLine> _lines = new();

    internal ExpenseClaim() { }

    public ExpenseClaim(Guid tenantId, Guid employeeId, string claimNumber, DateTime claimDate, string description, string currencyCode, decimal exchangeRate)
    {
        TenantId = tenantId;
        EmployeeId = employeeId;
        ClaimNumber = claimNumber;
        ClaimDate = claimDate;
        Description = description;
        CurrencyCode = currencyCode;
        ExchangeRate = exchangeRate;
        TotalAmount = 0;
        Status = ExpenseClaimStatus.Draft;
        CreatedAt = DateTime.UtcNow;
    }

    public void AddLine(Guid expenseAccountId, string description, DateTime expenseDate, decimal amount, string currencyCode, decimal exchangeRate, string? receiptReference = null)
    {
        if (Status != ExpenseClaimStatus.Draft)
            throw new InvalidOperationException("Cannot modify a non-draft expense claim.");

        if (amount <= 0)
            throw new ArgumentOutOfRangeException(nameof(amount), "Amount must be positive.");

        var line = new ExpenseClaimLine(Id, expenseAccountId, description, expenseDate, amount, currencyCode, exchangeRate, receiptReference);
        _lines.Add(line);
        RecalculateTotal();
    }

    public void RemoveLine(Guid lineId)
    {
        if (Status != ExpenseClaimStatus.Draft)
            throw new InvalidOperationException("Cannot modify a non-draft expense claim.");

        var line = _lines.FirstOrDefault(l => l.Id == lineId);
        if (line != null)
        {
            _lines.Remove(line);
            RecalculateTotal();
        }
    }

    public void Submit()
    {
        if (Status != ExpenseClaimStatus.Draft)
            throw new InvalidOperationException("Only draft claims can be submitted.");
        if (!_lines.Any())
            throw new InvalidOperationException("Cannot submit a claim with no lines.");

        Status = ExpenseClaimStatus.Submitted;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Approve(Guid? approverId)
    {
        if (Status != ExpenseClaimStatus.Submitted)
            throw new InvalidOperationException("Only submitted claims can be approved.");

        Status = ExpenseClaimStatus.Approved;
        ApprovedById = approverId;
        ApprovedAt = DateTime.UtcNow;
        UpdatedAt = DateTime.UtcNow;
    }

    public void Reject(string reason)
    {
        if (Status != ExpenseClaimStatus.Submitted)
            throw new InvalidOperationException("Only submitted claims can be rejected.");

        if (string.IsNullOrWhiteSpace(reason))
            throw new ArgumentException("Rejection reason is required.");

        Status = ExpenseClaimStatus.Rejected;
        RejectionReason = reason;
        UpdatedAt = DateTime.UtcNow;
    }

    public void AskForDetails(string detailsRequest)
    {
        if (Status != ExpenseClaimStatus.Submitted)
            throw new InvalidOperationException("Only submitted claims can be questioned for details.");

        if (string.IsNullOrWhiteSpace(detailsRequest))
            throw new ArgumentException("Details request is required.");

        // Send back to Draft so the claimant can edit and resubmit; preserve the
        // requested detail as the review note so the claimant knows what to fix.
        Status = ExpenseClaimStatus.Draft;
        ApprovedById = null;
        ApprovedAt = null;
        RejectionReason = $"[DETAILS REQUEST] {detailsRequest}";
        UpdatedAt = DateTime.UtcNow;
    }

    public void Pay()
    {
        if (Status != ExpenseClaimStatus.Approved)
            throw new InvalidOperationException("Only approved claims can be paid.");

        Status = ExpenseClaimStatus.Paid;
        UpdatedAt = DateTime.UtcNow;
    }

    public void UpdateDetails(Guid employeeId, DateTime claimDate, string description, string currencyCode, decimal exchangeRate)
    {
        if (Status != ExpenseClaimStatus.Draft)
            throw new InvalidOperationException("Only draft claims can be updated.");

        EmployeeId = employeeId;
        ClaimDate = claimDate;
        Description = description;
        CurrencyCode = currencyCode;
        ExchangeRate = exchangeRate;
        UpdatedAt = DateTime.UtcNow;
    }

    public void RecalculateTotal()
    {
        TotalAmount = _lines.Sum(l => l.AmountBaseCurrency);
        UpdatedAt = DateTime.UtcNow;
    }

    // Hydration path for persistence layer
    internal void HydrateLine(ExpenseClaimLine line) => _lines.Add(line);
}

public class ExpenseClaimLine : Entity
{
    public Guid ExpenseClaimId { get; internal set; }
    public Guid ExpenseAccountId { get; internal set; }
    public string Description { get; set; }
    public DateTime ExpenseDate { get; internal set; }
    public decimal Amount { get; internal set; }
    public string CurrencyCode { get; set; }
    public decimal ExchangeRate { get; internal set; }
    public decimal AmountBaseCurrency { get; internal set; }
    public string? ReceiptReference { get; internal set; }

    internal ExpenseClaimLine() { }

    public ExpenseClaimLine(Guid expenseClaimId, Guid expenseAccountId, string description, DateTime expenseDate, decimal amount, string currencyCode, decimal exchangeRate, string? receiptReference = null)
    {
        ExpenseClaimId = expenseClaimId;
        ExpenseAccountId = expenseAccountId;
        Description = description;
        ExpenseDate = expenseDate;
        Amount = amount;
        CurrencyCode = currencyCode;
        ExchangeRate = exchangeRate;
        AmountBaseCurrency = amount * exchangeRate;
        ReceiptReference = receiptReference;
    }
}

public enum ExpenseClaimStatus
{
    Draft = 0,
    Submitted = 1,
    Approved = 2,
    Rejected = 3,
    Paid = 4
}