using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSDomain.Finance;
using Dapper;
using Microsoft.Data.SqlClient;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;

namespace ErpSaaSPersistence.Finance;

public class ExpenseClaimRepository : DapperRepository<ExpenseClaim>, ErpSaaSApplication.Finance.IExpenseClaimRepository
{
    private readonly IDbConnectionFactory _dbFactory;

    public ExpenseClaimRepository(IDbConnectionFactory dbFactory) : base(dbFactory)
    {
        _dbFactory = dbFactory;
    }

    protected override string TableName => "erp.ExpenseClaims";

    protected override ExpenseClaim Map(dynamic r) => new ExpenseClaim(
        (Guid)r.TenantId,
        (Guid)r.EmployeeId,
        (string)r.ClaimNumber,
        (DateTime)r.ClaimDate,
        (string)r.Description,
        (string)r.CurrencyCode,
        (decimal)r.ExchangeRate
    )
    {
        Id = (Guid)r.Id,
        TotalAmount = (decimal)r.TotalAmount,
        Status = (ExpenseClaimStatus)r.Status,
        ApprovedById = r.ApprovedById == null ? null : (Guid)r.ApprovedById,
        ApprovedAt = r.ApprovedAt == null ? null : (DateTime)r.ApprovedAt,
        RejectionReason = r.RejectionReason == null ? null : (string)r.RejectionReason,
        CreatedAt = (DateTime)r.CreatedAt,
        UpdatedAt = r.UpdatedAt == null ? null : (DateTime)r.UpdatedAt
    };

    protected override async Task<int> InsertAsync(SqlConnection conn, ExpenseClaim entity, CancellationToken ct = default)
    {
        var sql = $@"
            INSERT INTO {TableName} (Id, TenantId, EmployeeId, ClaimNumber, ClaimDate, Description, TotalAmount, CurrencyCode, ExchangeRate, Status, ApprovedById, ApprovedAt, RejectionReason, CreatedAt, UpdatedAt)
            VALUES (@Id, @TenantId, @EmployeeId, @ClaimNumber, @ClaimDate, @Description, @TotalAmount, @CurrencyCode, @ExchangeRate, @Status, @ApprovedById, @ApprovedAt, @RejectionReason, @CreatedAt, @UpdatedAt)";

        return await conn.ExecuteAsync(sql, new
        {
            entity.Id,
            entity.TenantId,
            entity.EmployeeId,
            entity.ClaimNumber,
            entity.ClaimDate,
            entity.Description,
            entity.TotalAmount,
            entity.CurrencyCode,
            entity.ExchangeRate,
            entity.Status,
            entity.ApprovedById,
            entity.ApprovedAt,
            entity.RejectionReason,
            entity.CreatedAt,
            entity.UpdatedAt
        });
    }

    protected override async Task<int> UpdateAsync(SqlConnection conn, ExpenseClaim entity, CancellationToken ct = default)
    {
        var sql = $@"
            UPDATE {TableName} 
            SET Description = @Description, TotalAmount = @TotalAmount, CurrencyCode = @CurrencyCode, ExchangeRate = @ExchangeRate,
                Status = @Status, ApprovedById = @ApprovedById, ApprovedAt = @ApprovedAt, RejectionReason = @RejectionReason,
                UpdatedAt = @UpdatedAt
            WHERE Id = @Id AND TenantId = @TenantId";

        return await conn.ExecuteAsync(sql, new
        {
            entity.Id,
            entity.TenantId,
            entity.Description,
            entity.TotalAmount,
            entity.CurrencyCode,
            entity.ExchangeRate,
            entity.Status,
            entity.ApprovedById,
            entity.ApprovedAt,
            entity.RejectionReason,
            entity.UpdatedAt
        });
    }

    public async Task<ExpenseClaim?> GetByIdAsync(Guid id, Guid tenantId, CancellationToken ct = default)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(ct);
        var sql = $"SELECT * FROM {TableName} WHERE Id = @id AND TenantId = @tenantId";
        var result = await conn.QueryFirstOrDefaultAsync<dynamic>(sql, new { id, tenantId });
        var claim = result == null ? null : Map(result);
        
        if (claim != null)
        {
            await LoadLinesAsync(conn, claim);
        }
        return claim;
    }

    public async Task<IReadOnlyList<ExpenseClaim>> GetAllAsync(Guid tenantId, CancellationToken ct = default)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(ct);
        var sql = $"SELECT * FROM {TableName} WHERE TenantId = @tenantId ORDER BY ClaimDate DESC";
        var results = await conn.QueryAsync<dynamic>(sql, new { tenantId });
        var claims = results.Select(Map).ToList();
        
        foreach (var claim in claims)
        {
            await LoadLinesAsync(conn, claim);
        }
        return claims;
    }

    private async Task LoadLinesAsync(SqlConnection conn, ExpenseClaim claim)
    {
        var sql = "SELECT * FROM erp.ExpenseClaimLines WHERE ExpenseClaimId = @claimId";
        var lines = await conn.QueryAsync<dynamic>(sql, new { claimId = claim.Id });
        
        foreach (var line in lines)
        {
            var expenseLine = new ExpenseClaimLine(
                claim.Id,
                (Guid)line.ExpenseAccountId,
                (string)line.Description,
                (DateTime)line.ExpenseDate,
                (decimal)line.Amount,
                (string)line.CurrencyCode,
                (decimal)line.ExchangeRate,
                line.ReceiptReference == null ? null : (string)line.ReceiptReference
            )
            {
                Id = (Guid)line.Id,
                AmountBaseCurrency = (decimal)line.AmountBaseCurrency
            };
            claim.HydrateLine(expenseLine);
        }
    }

    public async Task<IReadOnlyList<ExpenseClaim>> GetByEmployeeAsync(Guid tenantId, Guid employeeId, CancellationToken ct = default)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(ct);
        var sql = $"SELECT * FROM {TableName} WHERE TenantId = @tenantId AND EmployeeId = @employeeId ORDER BY ClaimDate DESC";
        var results = await conn.QueryAsync<dynamic>(sql, new { tenantId, employeeId });
        var claims = results.Select(Map).ToList();
        
        foreach (var claim in claims)
        {
            await LoadLinesAsync(conn, claim);
        }
        return claims;
    }

    public async Task<IReadOnlyList<ExpenseClaim>> GetByStatusAsync(Guid tenantId, ExpenseClaimStatus status, CancellationToken ct = default)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(ct);
        var sql = $"SELECT * FROM {TableName} WHERE TenantId = @tenantId AND Status = @status ORDER BY ClaimDate DESC";
        var results = await conn.QueryAsync<dynamic>(sql, new { tenantId, status = (int)status });
        var claims = results.Select(Map).ToList();
        
        foreach (var claim in claims)
        {
            await LoadLinesAsync(conn, claim);
        }
        return claims;
    }

    public async Task<ExpenseClaim?> GetByClaimNumberAsync(Guid tenantId, string claimNumber, CancellationToken ct = default)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(ct);
        var sql = $"SELECT * FROM {TableName} WHERE TenantId = @tenantId AND ClaimNumber = @claimNumber";
        var result = await conn.QueryFirstOrDefaultAsync<dynamic>(sql, new { tenantId, claimNumber });
        var claim = result == null ? null : Map(result);
        
        if (claim != null)
        {
            await LoadLinesAsync(conn, claim);
        }
        return claim;
    }

    public async Task<bool> ClaimNumberExistsAsync(Guid tenantId, string claimNumber, CancellationToken ct = default)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(ct);
        var sql = $"SELECT COUNT(1) FROM {TableName} WHERE TenantId = @tenantId AND ClaimNumber = @claimNumber";
        var count = await conn.ExecuteScalarAsync<int>(sql, new { tenantId, claimNumber });
        return count > 0;
    }

    public async Task UpdateAsync(ExpenseClaim claim)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(CancellationToken.None);
        await UpdateAsync(conn, claim);
    }

    public async Task InsertLineAsync(ExpenseClaimLine line)
    {
        using var conn = await _dbFactory.CreateConnectionAsync(CancellationToken.None);
        var sql = @"
            INSERT INTO erp.ExpenseClaimLines (Id, ExpenseClaimId, ExpenseAccountId, ExpenseDate, Description, Amount, CurrencyCode, ExchangeRate, AmountBaseCurrency, ReceiptReference)
            VALUES (@Id, @ExpenseClaimId, @ExpenseAccountId, @ExpenseDate, @Description, @Amount, @CurrencyCode, @ExchangeRate, @AmountBaseCurrency, @ReceiptReference)";

        await conn.ExecuteAsync(sql, new
        {
            line.Id,
            line.ExpenseClaimId,
            line.ExpenseAccountId,
            line.ExpenseDate,
            line.Description,
            line.Amount,
            line.CurrencyCode,
            line.ExchangeRate,
            line.AmountBaseCurrency,
            line.ReceiptReference
        });
    }
}