using Dapper;
using ErpSaaSApplication.Reports.Dtos;

namespace ErpSaaSPersistence.Reports;

public class ReportService
{
    private readonly IDbConnectionFactory _db;

    public ReportService(IDbConnectionFactory db) => _db = db;

    public async Task<TrialBalanceDto> GetTrialBalanceAsync(Guid tenantId, DateTime? asOfDate = null, CancellationToken ct = default)
    {
        var cutoff = asOfDate ?? DateTime.UtcNow;
        await using var conn = await _db.CreateConnectionAsync(ct);

        var rows = await conn.QueryAsync<TrialBalanceRow>(
            @"SELECT a.Code AS AccountCode, a.Name AS AccountName,
                     CASE a.Type WHEN 0 THEN 'Asset' WHEN 1 THEN 'Liability' WHEN 2 THEN 'Equity' WHEN 3 THEN 'Revenue' WHEN 4 THEN 'Expense' END AS AccountType,
                     ISNULL(SUM(CASE WHEN jl.Side = 0 THEN jl.Amount ELSE 0 END), 0) AS DebitTotal,
                     ISNULL(SUM(CASE WHEN jl.Side = 1 THEN jl.Amount ELSE 0 END), 0) AS CreditTotal,
                     ISNULL(SUM(CASE WHEN jl.Side = 0 THEN jl.Amount ELSE 0 END), 0)
                       - ISNULL(SUM(CASE WHEN jl.Side = 1 THEN jl.Amount ELSE 0 END), 0) AS Balance
              FROM erp.Accounts a
              LEFT JOIN erp.JournalLines jl ON jl.AccountId = a.Id
              LEFT JOIN erp.JournalEntries je ON je.Id = jl.JournalEntryId AND je.TenantId = @tenantId AND je.Status = 1 AND je.EntryDate <= @cutoff
              WHERE a.TenantId = @tenantId
              GROUP BY a.Code, a.Name, a.Type
              ORDER BY a.Code",
            new { tenantId, cutoff });

        var list = rows.ToList();
        return new TrialBalanceDto(list, list.Sum(r => r.DebitTotal), list.Sum(r => r.CreditTotal));
    }

    public async Task<BalanceSheetDto> GetBalanceSheetAsync(Guid tenantId, DateTime? asOfDate = null, CancellationToken ct = default)
    {
        var tb = await GetTrialBalanceAsync(tenantId, asOfDate, ct);

        var assets = tb.Rows.Where(r => r.AccountType == "Asset")
            .Select(r => new BalanceSheetLineItem(r.AccountCode, r.AccountName, r.Balance)).ToList();
        var liabilities = tb.Rows.Where(r => r.AccountType == "Liability")
            .Select(r => new BalanceSheetLineItem(r.AccountCode, r.AccountName, Math.Abs(r.Balance))).ToList();
        var equity = tb.Rows.Where(r => r.AccountType == "Equity")
            .Select(r => new BalanceSheetLineItem(r.AccountCode, r.AccountName, Math.Abs(r.Balance))).ToList();

        return new BalanceSheetDto(assets, liabilities, equity,
            assets.Sum(a => a.Balance), liabilities.Sum(l => l.Balance), equity.Sum(e => e.Balance));
    }

    public async Task<IncomeStatementDto> GetIncomeStatementAsync(Guid tenantId, DateTime? startDate = null, DateTime? endDate = null, CancellationToken ct = default)
    {
        var start = startDate ?? new DateTime(DateTime.UtcNow.Year, 1, 1);
        var end = endDate ?? DateTime.UtcNow;
        await using var conn = await _db.CreateConnectionAsync(ct);

        var rows = await conn.QueryAsync(
            @"SELECT a.Code AS AccountCode, a.Name AS AccountName, a.Type,
                     ISNULL(SUM(CASE WHEN jl.Side = 0 THEN jl.Amount ELSE -jl.Amount END), 0) AS NetAmount
              FROM erp.Accounts a
              INNER JOIN erp.JournalLines jl ON jl.AccountId = a.Id
              INNER JOIN erp.JournalEntries je ON je.Id = jl.JournalEntryId AND je.TenantId = @tenantId AND je.Status = 1
              WHERE a.TenantId = @tenantId AND a.Type IN (3, 4) AND je.EntryDate >= @start AND je.EntryDate <= @end
              GROUP BY a.Code, a.Name, a.Type
              ORDER BY a.Code",
            new { tenantId, start, end });

        var revenue = rows.Where(r => (int)r.Type == 3)
            .Select(r => new IncomeStatementLineItem((string)r.AccountCode, (string)r.AccountName, Math.Abs((decimal)r.NetAmount))).ToList();
        var expenses = rows.Where(r => (int)r.Type == 4)
            .Select(r => new IncomeStatementLineItem((string)r.AccountCode, (string)r.AccountName, Math.Abs((decimal)r.NetAmount))).ToList();

        var totalRev = revenue.Sum(r => r.Amount);
        var totalExp = expenses.Sum(e => e.Amount);

        return new IncomeStatementDto(revenue, expenses, totalRev, totalExp, totalRev - totalExp);
    }

    public async Task<IReadOnlyList<StockMovementReportRow>> GetStockMovementsAsync(Guid tenantId, DateTime? startDate = null, DateTime? endDate = null, CancellationToken ct = default)
    {
        var start = startDate ?? DateTime.UtcNow.AddMonths(-3);
        var end = endDate ?? DateTime.UtcNow;
        await using var conn = await _db.CreateConnectionAsync(ct);

        var rows = await conn.QueryAsync<StockMovementReportRow>(
            @"SELECT sm.Id, sm.ProductId, p.Name AS ProductName, p.Sku AS ProductSku,
                     sm.FromWarehouseId, fw.Name AS FromWarehouseName,
                     sm.ToWarehouseId, tw.Name AS ToWarehouseName,
                     sm.Quantity,
                     CASE sm.Type WHEN 0 THEN 'Receive' WHEN 1 THEN 'Adjust' WHEN 2 THEN 'Transfer' ELSE 'Other' END AS Type,
                     sm.Reference, sm.OccurredOn
              FROM erp.StockMovements sm
              INNER JOIN erp.Products p ON p.Id = sm.ProductId
              LEFT JOIN erp.Warehouses fw ON fw.Id = sm.FromWarehouseId
              LEFT JOIN erp.Warehouses tw ON tw.Id = sm.ToWarehouseId
              WHERE sm.TenantId = @tenantId AND sm.OccurredOn >= @start AND sm.OccurredOn <= @end
              ORDER BY sm.OccurredOn DESC",
            new { tenantId, start, end });

        return rows.ToList();
    }
}
