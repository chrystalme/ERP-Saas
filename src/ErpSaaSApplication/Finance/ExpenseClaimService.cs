using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSApplication.Hr;
using ErpSaaSDomain.Finance;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace ErpSaaSApplication.Finance;

public class ExpenseClaimService
{
    private readonly IExpenseClaimRepository _repo;
    private readonly IAccountRepository _accountRepo;
    private readonly IEmployeeRepository _employeeRepo;
    private readonly IJournalEntryRepository _journalRepo;

    public ExpenseClaimService(
        IExpenseClaimRepository repo,
        IAccountRepository accountRepo,
        IEmployeeRepository employeeRepo,
        IJournalEntryRepository journalRepo)
    {
        _repo = repo;
        _accountRepo = accountRepo;
        _employeeRepo = employeeRepo;
        _journalRepo = journalRepo;
    }

    public async Task<ExpenseClaimDto> CreateAsync(Guid tenantId, CreateExpenseClaimDto dto, CancellationToken ct = default)
    {
        // Delegate to the more granular method
        return await CreateAsync(tenantId, dto.EmployeeId, dto.ClaimDate, dto.Description, dto.CurrencyCode, dto.ExchangeRate, ct);
    }

    public async Task<ExpenseClaimDto> CreateAsync(Guid tenantId, Guid employeeId, DateTime claimDate, string description, string currencyCode, decimal exchangeRate, CancellationToken ct = default)
    {
        var employee = await _employeeRepo.GetByIdAsync(employeeId, tenantId, ct);
        if (employee == null)
            throw new InvalidOperationException("Employee not found.");

        var claim = new ExpenseClaim(tenantId, employeeId, "", claimDate, description, currencyCode, exchangeRate);
        
        // Generate claim number
        var now = DateTime.UtcNow;
        var count = await _repo.GetAllAsync(tenantId, ct);
        var yearMonth = $"{now:yyyyMM}";
        var sequence = count.Count(c => c.ClaimNumber.StartsWith($"EXP-{yearMonth}")) + 1;
        var claimNumber = $"EXP-{yearMonth}-{sequence:D4}";
        claim.ClaimNumber = claimNumber;

        await _repo.AddAsync(claim);
        return ToDto(claim);
    }

    public async Task<ExpenseClaimDto> UpdateAsync(Guid tenantId, Guid claimId, UpdateExpenseClaimDto dto, CancellationToken ct = default)
    {
        var claim = await GetClaimOrThrow(tenantId, claimId);
        if (claim.Status != ExpenseClaimStatus.Draft)
            throw new InvalidOperationException("Only draft claims can be updated.");

        // Update employee if provided
        var employee = await _employeeRepo.GetByIdAsync(dto.EmployeeId, tenantId, ct);
        if (employee == null)
            throw new InvalidOperationException("Employee not found.");

        claim.UpdateDetails(dto.EmployeeId, dto.ClaimDate, dto.Description, dto.CurrencyCode, dto.ExchangeRate);

        await _repo.UpdateAsync(claim);
        return ToDto(claim);
    }

    public async Task<ExpenseClaimLineDto> AddLineAsync(Guid tenantId, Guid claimId, AddExpenseClaimLineDto dto, CancellationToken ct = default)
    {
        var claim = await GetClaimOrThrow(tenantId, claimId);
        if (claim.Status != ExpenseClaimStatus.Draft)
            throw new InvalidOperationException("Cannot add lines to a non-draft expense claim.");

        var account = await _accountRepo.GetByIdAsync(dto.ExpenseAccountId, tenantId);
        if (account == null)
            throw new InvalidOperationException("Expense account not found.");
        if (account.Type != AccountType.Expense)
            throw new InvalidOperationException("Only expense accounts can be used for expense claims.");

        claim.AddLine(dto.ExpenseAccountId, dto.Description, dto.ExpenseDate, dto.Amount, dto.CurrencyCode, dto.ExchangeRate, dto.ReceiptReference);
        await _repo.UpdateAsync(claim);
        
        // Also insert the new line into the database
        var newLine = claim.Lines.Last();
        await _repo.InsertLineAsync(newLine);

        var accountInfo = await _accountRepo.GetByIdAsync(dto.ExpenseAccountId, tenantId);
        return new ExpenseClaimLineDto(
            newLine.Id,
            dto.ExpenseAccountId,
            accountInfo?.Code ?? "",
            accountInfo?.Name ?? "",
            dto.ExpenseDate,
            dto.Description,
            dto.Amount,
            dto.CurrencyCode,
            dto.ExchangeRate,
            dto.Amount * dto.ExchangeRate,
            dto.ReceiptReference
        );
    }

    public async Task<ExpenseClaimDto> SubmitAsync(Guid tenantId, Guid claimId, CancellationToken ct = default)
    {
        var claim = await GetClaimOrThrow(tenantId, claimId);
        if (claim.Status != ExpenseClaimStatus.Draft)
            throw new InvalidOperationException("Only draft claims can be submitted.");
        if (!claim.Lines.Any())
            throw new InvalidOperationException("Cannot submit a claim with no lines.");

        claim.Submit();
        await _repo.UpdateAsync(claim);
        return ToDto(claim);
    }

    public async Task<ExpenseClaimDto> ApproveAsync(Guid tenantId, Guid claimId, Guid approverId, CancellationToken ct = default)
    {
        var claim = await GetClaimOrThrow(tenantId, claimId);
        if (claim.Status != ExpenseClaimStatus.Submitted)
            throw new InvalidOperationException("Only submitted claims can be approved.");

        var approver = await _employeeRepo.GetByIdAsync(approverId, tenantId);
        if (approver == null)
            throw new InvalidOperationException("Approver not found.");

        claim.Approve(approverId);
        await _repo.UpdateAsync(claim);
        return ToDto(claim);
    }

    public async Task<ExpenseClaimDto> RejectAsync(Guid tenantId, Guid claimId, Guid rejectorId, string reason, CancellationToken ct = default)
    {
        var claim = await GetClaimOrThrow(tenantId, claimId);
        if (claim.Status != ExpenseClaimStatus.Submitted)
            throw new InvalidOperationException("Only submitted claims can be rejected.");

        claim.Reject(reason);
        await _repo.UpdateAsync(claim);
        return ToDto(claim);
    }

    public async Task<ExpenseClaimDto> PayAsync(Guid tenantId, Guid claimId, CancellationToken ct = default)
    {
        var claim = await GetClaimOrThrow(tenantId, claimId);
        if (claim.Status != ExpenseClaimStatus.Approved)
            throw new InvalidOperationException("Only approved claims can be paid.");

        // Create journal entry for payment
        var cashAccount = (await _accountRepo.GetByTypeAsync(tenantId, AccountType.Asset)).FirstOrDefault(a => a.Code == "1000");
        if (cashAccount == null)
            throw new InvalidOperationException("Cash account (1000) not found.");

        var journalLines = new List<JournalLineDto>();
        
        // Debit expense accounts
        foreach (var line in claim.Lines)
        {
            journalLines.Add(new JournalLineDto(line.ExpenseAccountId, line.AmountBaseCurrency, "Debit"));
        }

        // Credit cash
        journalLines.Add(new JournalLineDto(cashAccount.Id, claim.TotalAmount, "Credit"));

        var journal = new JournalEntry(tenantId, $"EXP-{claim.ClaimNumber}", $"Expense reimbursement: {claim.Description}", DateTime.UtcNow, claim.CurrencyCode, claim.ExchangeRate);
        foreach (var line in journalLines)
        {
            journal.AddLine(line.AccountId, line.Amount, line.Side == "Debit" ? LineSide.Debit : LineSide.Credit);
        }
        journal.Post();

        // Save journal entry
        await _journalRepo.AddAsync(journal);

        // Mark claim as paid
        claim.Pay();
        await _repo.UpdateAsync(claim);
        return ToDto(claim);
    }

    public async Task<ExpenseClaimDto> AskForDetailsAsync(Guid tenantId, Guid claimId, string detailsRequest, CancellationToken ct = default)
    {
        var claim = await GetClaimOrThrow(tenantId, claimId);
        if (claim.Status != ExpenseClaimStatus.Submitted)
            throw new InvalidOperationException("Only submitted claims can be questioned for details.");

        // Add the details request to rejection reason field temporarily, or we could add a new field
        // For now, let's use the existing RejectionReason field but with a prefix to indicate it's a question
        claim.RejectionReason = $"[DETAILS REQUEST] {detailsRequest}";
        claim.UpdatedAt = DateTime.UtcNow;
        
        await _repo.UpdateAsync(claim);
        return ToDto(claim);
    }

    public async Task<IReadOnlyList<ExpenseClaimDto>> ListAsync(Guid tenantId, ExpenseClaimStatus? status = null, CancellationToken ct = default)
    {
        IReadOnlyList<ExpenseClaim> claims;
        if (status.HasValue)
            claims = await _repo.GetByStatusAsync(tenantId, status.Value, ct);
        else
            claims = await _repo.GetAllAsync(tenantId, ct);

        return claims.Select(ToDto).ToList();
    }

    public async Task<IReadOnlyList<ExpenseClaimDto>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default)
    {
        var claims = await _repo.GetByEmployeeAsync(tenantId, employeeId, ct);
        return claims.Select(ToDto).ToList();
    }

    public async Task<ExpenseClaimDto?> GetByIdAsync(Guid tenantId, Guid id, CancellationToken ct = default)
    {
        var claim = await _repo.GetByIdAsync(id, tenantId);
        return claim == null ? null : ToDto(claim);
    }

    public async Task<ExpenseClaimSummaryDto> GetSummaryAsync(Guid tenantId, CancellationToken ct = default)
    {
        var claims = await _repo.GetAllAsync(tenantId);
        return new ExpenseClaimSummaryDto(
            claims.Count,
            claims.Count(c => c.Status == ExpenseClaimStatus.Submitted),
            claims.Where(c => c.Status == ExpenseClaimStatus.Submitted).Sum(c => c.TotalAmount),
            claims.Where(c => c.Status == ExpenseClaimStatus.Approved).Sum(c => c.TotalAmount),
            claims.Where(c => c.Status == ExpenseClaimStatus.Paid).Sum(c => c.TotalAmount)
        );
    }

    private async Task<ExpenseClaim> GetClaimOrThrow(Guid tenantId, Guid claimId)
    {
        var claim = await _repo.GetByIdAsync(claimId, tenantId);
        if (claim == null)
            throw new InvalidOperationException("Expense claim not found.");
        return claim;
    }

    private ExpenseClaimDto ToDto(ExpenseClaim claim)
    {
        return new ExpenseClaimDto(
            claim.Id,
            claim.ClaimNumber,
            claim.EmployeeId,
            "", // Employee name would come from employee repo
            claim.ClaimDate,
            claim.Description,
            claim.TotalAmount,
            claim.CurrencyCode,
            claim.ExchangeRate,
            claim.Status.ToString(),
            claim.ApprovedById,
            null, // Approver name
            claim.ApprovedAt,
            claim.RejectionReason,
            claim.CreatedAt,
            claim.UpdatedAt,
            claim.Lines.Select(l => new ExpenseClaimLineDto(
                l.Id,
                l.ExpenseAccountId,
                "", // Account code
                "", // Account name
                l.ExpenseDate,
                l.Description,
                l.Amount,
                l.CurrencyCode,
                l.ExchangeRate,
                l.AmountBaseCurrency,
                l.ReceiptReference
            )).ToList()
        );
    }
}