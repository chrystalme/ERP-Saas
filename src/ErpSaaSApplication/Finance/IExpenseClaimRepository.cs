using ErpSaaSDomain.Common;
using ErpSaaSDomain.Finance;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace ErpSaaSApplication.Finance;

public interface IExpenseClaimRepository : IRepository<ExpenseClaim>
{
    Task<ExpenseClaim?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<ExpenseClaim>> GetAllAsync(Guid tenantId, CancellationToken ct = default);
    Task<IReadOnlyList<ExpenseClaim>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default);
    Task<IReadOnlyList<ExpenseClaim>> GetByStatusAsync(Guid tenantId, ExpenseClaimStatus status, CancellationToken ct = default);
    Task<ExpenseClaim?> GetByClaimNumberAsync(Guid tenantId, string claimNumber, CancellationToken ct = default);
    Task<bool> ClaimNumberExistsAsync(Guid tenantId, string claimNumber, CancellationToken ct = default);
    Task UpdateAsync(ExpenseClaim claim);
    Task InsertLineAsync(ExpenseClaimLine line);
}