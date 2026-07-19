using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Procurement;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly FinanceService _finance;
    private readonly InventoryService _inventory;
    private readonly ProcurementService _procurement;
    private readonly HrService _hr;
    private readonly IHttpContextAccessor _ctx;

    public DashboardController(
        FinanceService finance,
        InventoryService inventory,
        ProcurementService procurement,
        HrService hr,
        IHttpContextAccessor ctx)
    {
        _finance = finance;
        _inventory = inventory;
        _procurement = procurement;
        _hr = hr;
        _ctx = ctx;
    }

    private Guid TenantId => Guid.Parse(_ctx.HttpContext!.User.FindFirst("tenant_id")!.Value);

    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary(CancellationToken ct)
    {
        var tenantId = TenantId;

        // Parallel fetch for speed
        var accountsTask = _finance.ListAccountsAsync(tenantId, ct);
        var productsTask = _inventory.ListProductsAsync(tenantId, ct);
        var warehousesTask = _inventory.ListWarehousesAsync(tenantId, ct);
        var suppliersTask = _procurement.ListSuppliersAsync(tenantId, ct);
        var posTask = _procurement.ListPurchaseOrdersAsync(tenantId, ct);
        var departmentsTask = _hr.ListDepartmentsAsync(tenantId, ct);
        var employeesTask = _hr.ListEmployeesAsync(tenantId, ct);
        var leavesTask = _hr.ListLeaveRequestsAsync(tenantId, ct);
        var monthlyAggregatesTask = _finance.GetMonthlyAggregatesAsync(tenantId, ct);
        var recentEntriesTask = _finance.ListPostedEntriesAsync(tenantId, ct);

        await Task.WhenAll(accountsTask, productsTask, warehousesTask, suppliersTask,
            posTask, departmentsTask, employeesTask, leavesTask, monthlyAggregatesTask, recentEntriesTask);

        var accounts = await accountsTask;
        var products = await productsTask;
        var warehouses = await warehousesTask;
        var suppliers = await suppliersTask;
        var pos = await posTask;
        var departments = await departmentsTask;
        var employees = await employeesTask;
        var leaves = await leavesTask;
        var monthlyAggregates = await monthlyAggregatesTask;
        var recentEntries = await recentEntriesTask;

        // KPIs
        var kpis = new
        {
            accountCount = accounts.Count,
            productCount = products.Count,
            warehouseCount = warehouses.Count,
            supplierCount = suppliers.Count,
            openPoCount = pos.Count(p => p.Status == ErpSaaSDomain.Procurement.PoStatus.Approved),
            employeeCount = employees.Count,
            departmentCount = departments.Count,
            pendingLeaveCount = leaves.Count(l => l.Status == ErpSaaSDomain.Hr.LeaveStatus.Pending),
        };

        // Monthly revenue vs expense (from pre-aggregated SQL query)
        var monthlySeries = monthlyAggregates
            .Select(m => new
            {
                month = $"{m.Year}-{m.Month:D2}",
                revenue = m.Revenue,
                expense = m.Expense
            })
            .ToList();

        // Expense breakdown by account type (from accounts with expense type)
        var expenseAccounts = accounts.Where(a => a.Type == ErpSaaSDomain.Finance.AccountType.Expense).ToList();
        var expenseBreakdown = expenseAccounts
            .Select(a => new { account = a.Code + " " + a.Name, type = a.Type.ToString() })
            .ToList();

        // Module activity counts
        var moduleActivity = new
        {
            finance = recentEntries.Count,
            inventory = products.Count + warehouses.Count,
            procurement = pos.Count,
            hr = employees.Count + leaves.Count
        };

        // Recent activity (last 10 posted entries + last 5 POs + last 5 leaves)
        var recentEntriesDto = recentEntries
            .OrderByDescending(e => e.EntryDate)
            .Take(10)
            .Select(e => new
            {
                type = "JournalEntry",
                date = e.EntryDate,
                description = e.Description,
                reference = e.Reference,
                amount = e.Lines.Sum(l => l.Amount)
            })
            .ToList();

        var recentPos = pos
            .OrderByDescending(p => p.CreatedAt)
            .Take(5)
            .Select(p => new
            {
                type = "PurchaseOrder",
                date = p.CreatedAt,
                description = p.PoNumber,
                reference = p.Status.ToString(),
                amount = p.Lines.Sum(l => l.Quantity * l.UnitPrice)
            })
            .ToList();

        var recentLeaves = leaves
            .OrderByDescending(l => l.StartDate)
            .Take(5)
            .Select(l => new
            {
                type = "LeaveRequest",
                date = l.StartDate,
                description = $"{l.EmployeeId} - {l.Reason}",
                reference = l.Status.ToString(),
                amount = (decimal?)null
            })
            .ToList();

        var recentActivity = recentEntriesDto
            .Cast<object>()
            .Concat(recentPos.Cast<object>())
            .Concat(recentLeaves.Cast<object>())
            .OrderByDescending(x => ((dynamic)x).date)
            .Take(15)
            .ToList();

        return Ok(new
        {
            kpis,
            monthlySeries,
            expenseBreakdown,
            moduleActivity,
            recentActivity
        });
    }
}
