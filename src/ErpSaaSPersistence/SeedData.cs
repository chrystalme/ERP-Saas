using Dapper;
using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Inventory.Dtos;
using ErpSaaSApplication.Procurement;
using ErpSaaSApplication.Procurement.Dtos;
using ErpSaaSDomain.Finance;
using ErpSaaSDomain.Hr;
using ErpSaaSDomain.Inventory;
using ErpSaaSDomain.Procurement;
using ErpSaaSPersistence.Finance;
using ErpSaaSPersistence.Hr;
using ErpSaaSPersistence.Inventory;
using ErpSaaSPersistence.Procurement;
using Microsoft.Data.SqlClient;
using System.Data;

namespace ErpSaaSPersistence;

/// <summary>
/// Seeds demo data for the ERP SaaS application. Runs idempotently on startup.
/// </summary>
public static class SeedData
{
    private const int TargetProducts = 120;
    private const int TargetSuppliers = 40;
    private const int TargetEmployees = 80;
    private const int TargetLeaveRequests = 120;
    private const int TargetPurchaseOrders = 150;
    private const int TargetStockMovements = 150;
    private const int HistoryMonths = 18;

    private static readonly Guid DemoTenantId = new("11111111-1111-1111-1111-111111111111");
    private const string DemoTenantName = "Demo Corp";

    public static async Task RunAsync(IDbConnectionFactory dbFactory, CancellationToken ct = default)
    {
        await using var conn = await dbFactory.CreateConnectionAsync(ct);
        
        // Ensure demo tenant exists
        await conn.ExecuteAsync(
            "IF NOT EXISTS (SELECT 1 FROM erp.Tenants WHERE Id = @id) INSERT INTO erp.Tenants (Id, Name, CreatedAt) VALUES (@id, @name, SYSUTCDATETIME())",
            new { id = DemoTenantId, name = DemoTenantName });

        var db = dbFactory;
        var finance = new FinanceService(
            new ErpSaaSPersistence.Finance.AccountRepository(db), new ErpSaaSPersistence.Finance.JournalEntryRepository(db), new ErpSaaSPersistence.Finance.InvoiceRepository(db));
        var inventory = new InventoryService(
            new ErpSaaSPersistence.Inventory.ProductRepository(db), new ErpSaaSPersistence.Inventory.WarehouseRepository(db),
            new ErpSaaSPersistence.Inventory.StockLevelRepository(db), new ErpSaaSPersistence.Inventory.StockMovementRepository(db));
        var procurement = new ProcurementService(
            new ErpSaaSPersistence.Procurement.SupplierRepository(db), new ErpSaaSPersistence.Procurement.PurchaseOrderRepository(db), new ErpSaaSPersistence.Procurement.SupplierCategoryRepository(db), inventory, finance);
        var hr = new HrService(
            new ErpSaaSPersistence.Hr.DepartmentRepository(db), new ErpSaaSPersistence.Hr.EmployeeRepository(db),
            new ErpSaaSPersistence.Hr.LeaveRequestRepository(db), new ErpSaaSPersistence.Hr.PayrollRunRepository(db));

        var expenseClaims = new ExpenseClaimService(
            new ErpSaaSPersistence.Finance.ExpenseClaimRepository(db),
            new ErpSaaSPersistence.Finance.AccountRepository(db),
            new ErpSaaSPersistence.Hr.EmployeeRepository(db),
            new ErpSaaSPersistence.Finance.JournalEntryRepository(db));

        var t = DemoTenantId;
        var now = DateTime.UtcNow;

        // ---- 1. Chart of accounts (20) ----
        var accountDefs = new (string code, string name, AccountType type)[]
        {
            ("1000", "Cash", AccountType.Asset),
            ("1100", "Accounts Receivable", AccountType.Asset),
            ("1200", "Prepaid Expenses", AccountType.Asset),
            ("1400", "Inventory", AccountType.Asset),
            ("1500", "Equipment", AccountType.Asset),
            ("1600", "Accumulated Depreciation", AccountType.Asset),
            ("2000", "Accounts Payable", AccountType.Liability),
            ("2100", "Accrued Liabilities", AccountType.Liability),
            ("2200", "Short-Term Loans", AccountType.Liability),
            ("3000", "Owner's Equity", AccountType.Equity),
            ("3100", "Retained Earnings", AccountType.Equity),
            ("4000", "Sales Revenue", AccountType.Revenue),
            ("4100", "Service Revenue", AccountType.Revenue),
            ("4200", "Interest Income", AccountType.Revenue),
            ("5000", "Cost of Goods Sold", AccountType.Expense),
            ("5100", "Rent Expense", AccountType.Expense),
            ("5200", "Salaries Expense", AccountType.Expense),
            ("5300", "Marketing Expense", AccountType.Expense),
            ("5400", "Utilities Expense", AccountType.Expense),
            ("5500", "Office Supplies Expense", AccountType.Expense),
        };
        foreach (var a in accountDefs)
            await SafeAccount(finance, t, a.code, a.name, a.type);

        var accounts = await finance.ListAccountsAsync(t, ct);
        var cash = accounts.First(a => a.Code == "1000");
        var ar = accounts.First(a => a.Code == "1100");
        var revenue = accounts.First(a => a.Code == "4000");
        var serviceRev = accounts.First(a => a.Code == "4100");
        var cogs = accounts.First(a => a.Code == "5000");
        var inventoryAcct = accounts.First(a => a.Code == "1400");
        var rent = accounts.First(a => a.Code == "5100");
        var salaries = accounts.First(a => a.Code == "5200");
        var marketing = accounts.First(a => a.Code == "5300");
        var utilities = accounts.First(a => a.Code == "5400");
        var supplies = accounts.First(a => a.Code == "5500");
        var ap = accounts.First(a => a.Code == "2000");
        
        var expenseAccounts = accounts.Where(a => a.Type == AccountType.Expense).ToList();

        // ---- 2. Warehouses (5) ----
        var warehouseDefs = new (string code, string name, string loc)[]
        {
            ("WH-EAST", "East Warehouse", "New York, NY"),
            ("WH-WEST", "West Warehouse", "Los Angeles, CA"),
            ("WH-CENT", "Central Warehouse", "Chicago, IL"),
            ("WH-SOUTH", "South Warehouse", "Houston, TX"),
            ("WH-NORTH", "North Warehouse", "Seattle, WA"),
        };
        foreach (var w in warehouseDefs) await SafeWarehouse(inventory, t, w.code, w.name, w.loc);
        var warehouses = await inventory.ListWarehousesAsync(t, ct);

        // ---- 3. Products (120) ----
        var categories = new[] { "Widget", "Gadget", "Tool", "Component", "Part", "Device", "Material", "Supply" };
        var adjectives = new[] { "Premium", "Industrial", "Standard", "Heavy-Duty", "Compact", "Smart", "Eco", "Pro" };
        for (int i = 1; i <= TargetProducts; i++)
        {
            var sku = $"SKU-{i:D4}";
            var name = $"{adjectives[i % adjectives.Length]} {categories[(i * 3) % categories.Length]} {i}";
            await SafeProduct(inventory, t, sku, name, "EA", 10, 100);
        }
        var products = await inventory.ListProductsAsync(t, ct);
        
        // Debug: ensure products were created
        if (products.Count == 0)
        {
            throw new InvalidOperationException("No products were created during seeding!");
        }

        // ---- 4. Suppliers (40) ----
        var supplierNames = new[]
        {
            "Acme Supplies", "Global Parts Inc", "Tech Components Ltd", "Prime Materials Co", "Nordic Trading",
            "Blue Ocean Imports", "Summit Logistics", "Cedar & Co", "Apex Industrial", "Vertex Supply",
            "Pioneer Goods", "Meridian Trading", "Ironclad Mfg", "Coastal Distributors", "Granite Supply",
            "Helix Components", "Orbit Materials", "Quanta Parts", "Redwood Mfg", "Sterling Imports",
            "Titan Procurement", "Unity Supplies", "Vanguard Goods", "Westbrook Co", "Xylem Trading",
            "Yankee Components", "Zephyr Supply", "Atlas Materials", "Beacon Distributors", "Cobalt Mfg",
            "Delta Parts", "Echo Supply", "Falcon Trading", "Gemini Imports", "Horizon Goods",
            "Indigo Components", "Juno Mfg", "Keystone Supply", "Lumen Trading", "Monarch Materials",
            "Delta Parts", "Echo Supply", "Falcon Trading", "Gemini Imports", "Horizon Goods",
            "Indigo Components", "Juno Mfg", "Keystone Supply", "Lumen Trading", "Monarch Materials",
        };
        foreach (var s in supplierNames) await SafeSupplier(procurement, t, s, $"contact@{s.ToLower().Replace(' ', '.')}.example");
        var suppliers = await procurement.ListSuppliersAsync(t, ct);
        
        // Debug: ensure suppliers were created
        if (suppliers.Count == 0)
        {
            throw new InvalidOperationException("No suppliers were created during seeding!");
        }

        // ---- 5. Departments (10) ----
        var deptNames = new[] { "Operations", "Engineering", "Sales", "Marketing", "Finance", "HR", "IT", "Logistics", "Quality", "Customer Success" };
        foreach (var d in deptNames) await SafeDepartment(hr, t, d);
        var departments = await hr.ListDepartmentsAsync(t, ct);

        // ---- 6. Employees (80) ----
        var firstNames = new[] { "James", "Mary", "John", "Patricia", "Robert", "Jennifer", "Michael", "Linda", "William", "Elizabeth", "David", "Barbara", "Richard", "Susan", "Joseph", "Jessica", "Thomas", "Sarah", "Charles", "Karen", "Chris", "Nancy", "Daniel", "Lisa", "Paul", "Margaret", "Mark", "Sandra", "Donald", "Ashley", "Steven", "Kim", "Andrew", "Emily", "Josh", "Anna", "Ryan", "Michelle", "Grace", "Leo" };
        var lastNames = new[] { "Smith", "Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Hernandez", "Lopez", "Gonzalez", "Wilson", "Anderson", "Thomas", "Taylor", "Moore", "Jackson", "Martin", "Lee", "Perez", "Thompson", "White", "Harris", "Clark", "Lewis", "Walker", "Hall", "Young", "King", "Wright", "Scott", "Adams", "Baker", "Nelson", "Carter", "Mitchell", "Roberts", "Turner" };
        var rnd = new Random(42);
        for (int i = 1; i <= TargetEmployees; i++)
        {
            var fn = firstNames[rnd.Next(firstNames.Length)];
            var ln = lastNames[rnd.Next(lastNames.Length)];
            var dept = departments[rnd.Next(departments.Count)];
            var salary = 3500m + rnd.Next(0, 70) * 100m; // 3500-10400
            var hire = now.AddDays(-rnd.Next(30, 2000));
            try
            {
                var emp = await hr.CreateEmployeeAsync(t, $"EMP-{i:D4}", $"{fn} {ln}", salary, ct);
                emp.AssignDepartment(dept.Id);
                // persist department assignment via repository update path
                await UpdateEmployeeDepartment(db, t, emp.Id, dept.Id, ct);
            }
            catch { /* exists */ }
        }
        var employees = await hr.ListEmployeesAsync(t, ct);

        // ---- Seed demo users (after employees exist so we can link EmployeeId) ----
        await SeedDemoUsers(conn, ct);

        // ---- 7. Leave requests (120) ----
        for (int i = 0; i < TargetLeaveRequests; i++)
        {
            var emp = employees[rnd.Next(employees.Count)];
            var start = now.AddDays(-rnd.Next(0, 500));
            var days = rnd.Next(1, 14);
            var end = start.AddDays(days);
            try
            {
                var leave = await hr.RequestLeaveAsync(t, emp.Id, start, end, LeaveReason(rnd), ct);
                // Randomly approve ~60%
                if (rnd.Next(0, 100) < 60)
                {
                    try { await hr.ApproveLeaveAsync(t, leave.Id, ct); } catch { /* overlap guard */ }
                }
            }
            catch { /* exists / overlap */ }
        }

        // ---- 8. Purchase orders (150) over history ----
        for (int i = 0; i < TargetPurchaseOrders; i++)
        {
            var supplier = suppliers[rnd.Next(suppliers.Count)];
            var poDate = now.AddMonths(-rnd.Next(0, HistoryMonths)).AddDays(-rnd.Next(0, 28));
            var poNum = $"PO-{poDate:yyyyMM}-{i:D4}";
            try
            {
                var po = await procurement.CreatePoAsync(t, poNum, supplier.Id, new[]
                            {
                                new PoLineDto(products[rnd.Next(products.Count)].Id, rnd.Next(5, 50), 10m + rnd.Next(0, 500)),
                                new PoLineDto(products[rnd.Next(products.Count)].Id, rnd.Next(5, 50), 10m + rnd.Next(0, 500)),
                            }, "USD", 1.0m, ct);
                // Backdate the PO so its journal entry spreads across history.
                await SetPoOrderDate(db, t, po.Id, poDate, ct);
                // mostly approve + receive
                var roll = rnd.Next(0, 100);
                if (roll < 70) { await procurement.ApprovePoAsync(t, po.Id, ct); await procurement.ReceivePoAsync(t, po.Id, warehouses[rnd.Next(warehouses.Count)].Id, ct); }
                else if (roll < 85) { await procurement.ApprovePoAsync(t, po.Id, ct); }
            }
            catch { /* exists */ }
        }

        // ---- 9. Stock movements (150) ----
        for (int i = 0; i < TargetStockMovements; i++)
        {
            var product = products[rnd.Next(products.Count)];
            var wh = warehouses[rnd.Next(warehouses.Count)];
            var qty = rnd.Next(1, 40);
            var ref_ = $"SEED-{i:D4}";
            // Use ReceiveStockAsync (always positive) so seeded stock never goes negative.
            // Provide unitCost (5th param) and reference (6th param)
            await inventory.ReceiveStockAsync(t, product.Id, wh.Id, qty, 10m, ref_, ct);
        }

        // ---- 10. Journal entries (180) across 18 months ----
        // Always re-seed the monthly revenue/expense history (idempotent by reference).
        {
            for (int m = HistoryMonths - 1; m >= 0; m--)
            {
                var monthDate = new DateTime(now.Year, now.Month, 1).AddMonths(-m);
                var baseRev = 80000m + rnd.Next(0, 40000);
                var servicePortion = baseRev * 0.35m;
                var salesPortion = baseRev - servicePortion;
                var totalCogs = (salesPortion + servicePortion) * 0.5m;
                var rentAmt = 12000m;
                var salaryAmt = employees.Count * 4500m;
                var mktAmt = 5000m + rnd.Next(0, 6000);
                var utilAmt = 2500m + rnd.Next(0, 1500);
                var supAmt = 1500m + rnd.Next(0, 2000);
                var totalExpense = totalCogs + rentAmt + salaryAmt + mktAmt + utilAmt + supAmt;

                // Revenue entry
                await finance.PostJournalEntryAsync(t, $"REV-{monthDate:yyyyMM}",
                    $"Revenue for {monthDate:MMMM yyyy}",
                    new List<JournalLineDto>
                    {
                        new(cash.Id, salesPortion, "Debit"),
                        new(ar.Id, servicePortion, "Debit"),
                        new(revenue.Id, salesPortion, "Credit"),
                        new(serviceRev.Id, servicePortion, "Credit"),
                    }, monthDate, "USD", 1.0m, ct);

                // Expense entry
                await finance.PostJournalEntryAsync(t, $"EXP-{monthDate:yyyyMM}",
                    $"Expenses for {monthDate:MMMM yyyy}",
                    new List<JournalLineDto>
                    {
                        new(cogs.Id, totalCogs, "Debit"),
                        new(inventoryAcct.Id, totalCogs, "Credit"),
                        new(rent.Id, rentAmt, "Debit"),
                        new(cash.Id, rentAmt, "Credit"),
                        new(salaries.Id, salaryAmt, "Debit"),
                        new(cash.Id, salaryAmt, "Credit"),
                        new(marketing.Id, mktAmt, "Debit"),
                        new(cash.Id, mktAmt, "Credit"),
                        new(utilities.Id, utilAmt, "Debit"),
                        new(cash.Id, utilAmt, "Credit"),
                        new(supplies.Id, supAmt, "Debit"),
                        new(cash.Id, supAmt, "Credit"),
                    }, monthDate, "USD", 1.0m, ct);
            }
        }

        // ---- 11. Payroll runs (one per past 18 months) ----
        for (int m = HistoryMonths - 1; m >= 0; m--)
        {
            var d = new DateTime(now.Year, now.Month, 1).AddMonths(-m);
            try { await hr.RunPayrollAsync(t, d.Month, d.Year, ct); } catch { /* exists */ }
        }

        // ---- 12. Expense Claims (50) ----
        var seededExpenseAccounts = accounts.Where(a => a.Type == AccountType.Expense).ToList();
        for (int i = 0; i < 50; i++)
        {
            var emp = employees[rnd.Next(employees.Count)];
            var claimDate = now.AddDays(-rnd.Next(0, 300));
            var claimNumber = $"EXP-{claimDate:yyyyMM}-{i+1:D4}";
            var claimDto = new CreateExpenseClaimDto(emp.Id, claimDate, $"Business expense: {ExpenseReason(rnd)}", "USD", 1.0m);
          
            var claim = await SafeExpenseClaim(expenseClaims, t, claimDto, ct, claimNumber);
          
            if (claim != null)
            {
                // Add 1-3 lines per claim
                var lineCount = rnd.Next(1, 4);
                for (int l = 0; l < lineCount; l++)
                {
                    var expenseAcct = seededExpenseAccounts[rnd.Next(seededExpenseAccounts.Count)];
                    var expenseDate = claimDate.AddDays(-rnd.Next(0, 30));
                    var amount = 50m + rnd.Next(0, 500);
                    try
                    {
                        var lineDto = new AddExpenseClaimLineDto(expenseAcct.Id, expenseDate, ExpenseLineDesc(rnd), amount, "USD", 1.0m, null);
                        await expenseClaims.AddLineAsync(t, claim.Id, lineDto, ct);
                    }
                    catch { /* skip duplicate */ }
                }
    
                // Randomly submit ~70%
                if (rnd.Next(0, 100) < 70)
                {
                    try { await expenseClaims.SubmitAsync(t, claim.Id, ct); } catch { }
            
                    // Randomly approve ~50% of submitted
                    if (rnd.Next(0, 100) < 50)
                    {
                        try { await expenseClaims.ApproveAsync(t, claim.Id, employees[rnd.Next(employees.Count)].Id, ct); } catch { }
                
                        // Randomly pay ~30% of approved
                        if (rnd.Next(0, 100) < 30)
                        {
                            try { await expenseClaims.PayAsync(t, claim.Id, ct); } catch { }
                        }
                    }
                }
            }
        }

        // ---- 13. Notifications (lifecycle observable) ----
        await SeedNotifications(dbFactory, t, now, ct);

        // ---- 14. Audit Log (lifecycle observable) ----
        await SeedAuditLog(dbFactory, t, now, ct);
    }

    private static string LeaveReason(Random rnd) =>
        new[] { "Vacation", "Sick leave", "Personal day", "Family event", "Medical appointment", "Conference", "Moving house", "Wedding" }[rnd.Next(8)];

    private static string ExpenseReason(Random rnd) =>
        new[] { "Client dinner", "Travel to conference", "Office supplies", "Team lunch", "Software license", "Training materials", "Taxi fare", "Hotel stay" }[rnd.Next(8)];

    private static string ExpenseLineDesc(Random rnd) =>
        new[] { "Taxi to airport", "Hotel 2 nights", "Meals with client", "Conference registration", "Office supplies", "Software subscription", "Training book", "Parking fees" }[rnd.Next(8)];

    private static async Task<ExpenseClaimDto?> SafeExpenseClaim(
            ExpenseClaimService svc, Guid tenantId, CreateExpenseClaimDto dto, CancellationToken ct, string claimNumber)
        {
            try 
            { 
                return await svc.CreateAsync(tenantId, dto, ct); 
            }
            catch { return null; }
        }

    private static async Task UpdateEmployeeDepartment(IDbConnectionFactory db, Guid tenantId, Guid empId, Guid deptId, CancellationToken ct)
    {
        await using var conn = await db.CreateConnectionAsync(ct);
        await conn.ExecuteAsync(
            "UPDATE erp.Employees SET DepartmentId = @dept WHERE Id = @id AND TenantId = @t",
            new { dept = deptId, id = empId, t = tenantId });
    }

    private static async Task SetPoOrderDate(IDbConnectionFactory db, Guid tenantId, Guid poId, DateTime orderDate, CancellationToken ct)
    {
        await using var conn = await db.CreateConnectionAsync(ct);
        await conn.ExecuteAsync(
            "UPDATE erp.PurchaseOrders SET OrderDate = @d WHERE Id = @id AND TenantId = @t",
            new { d = orderDate, id = poId, t = tenantId });
    }

    private static async Task SafeAccount(FinanceService svc, Guid t, string code, string name, AccountType type)
    {
        try { await svc.CreateAccountAsync(t, code, name, type); }
        catch (InvalidOperationException) { /* already exists */ }
    }

    private static async Task SafeWarehouse(InventoryService svc, Guid t, string code, string name, string loc)
    {
        try { await svc.CreateWarehouseAsync(t, code, name, loc); }
        catch (InvalidOperationException) { /* already exists */ }
        catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 2627) { /* unique constraint violation */ }
    }

    private static async Task SafeProduct(InventoryService svc, Guid t, string sku, string name, string uom, decimal stdCost, decimal avgCost)
    {
        try { await svc.CreateProductAsync(t, sku, name, null, uom, null, null); }
        catch (InvalidOperationException) { /* already exists */ }
        catch (Microsoft.Data.SqlClient.SqlException ex) when (ex.Number == 2627) { /* unique constraint violation */ }
    }

    private static async Task SafeSupplier(ProcurementService svc, Guid t, string name, string email)
    {
        try { await svc.CreateSupplierAsync(t, name, email, null); }
        catch (InvalidOperationException) { /* already exists */ }
    }

    private static async Task SafeDepartment(HrService svc, Guid t, string name)
    {
        try { await svc.CreateDepartmentAsync(t, name); }
        catch (InvalidOperationException) { /* already exists */ }
    }

    private static async Task SeedDemoUsers(SqlConnection conn, CancellationToken ct)
    {
        // First, ensure we have some employees to link to
        var employeeIds = (await conn.QueryAsync<Guid>(
            "SELECT Id FROM erp.Employees WHERE TenantId = @tenantId", 
            new { tenantId = DemoTenantId })).ToList();

        Guid? financeAdminEmployeeId = employeeIds.Count > 0 ? employeeIds[0] : null;
        Guid? procurementManagerEmployeeId = employeeIds.Count > 1 ? employeeIds[1] : financeAdminEmployeeId;
        Guid? employeeEmployeeId = employeeIds.Count > 2 ? employeeIds[2] : financeAdminEmployeeId;

        // UPSERT Finance Admin user - PBKDF2 hash of "Finance123!"
        await conn.ExecuteAsync(
            @"
            DELETE FROM erp.Users WHERE Email = @email AND TenantId = @tenantId;
            INSERT INTO erp.Users (Id, TenantId, Username, Email, PasswordHash, Role, EmployeeId, CreatedAt)
            VALUES (@id, @tenantId, @username, @email, @hash, @role, @employeeId, SYSUTCDATETIME())",
            new
            {
                id = Guid.NewGuid(),
                tenantId = DemoTenantId,
                username = "financeadmin",
                email = "finance@erp.test",
                // PBKDF2 hash of "Finance123!" (100000 iterations, SHA256, 32 bytes)
                hash = "pbkdf2:IqcgbaYD28NmWcX8d1pLAQ==:oFv2vNaUABdjofIl3w9HMR8tTw0uCVyFnLzsSiPUoKU=",
                role = "FinanceAdmin",
                employeeId = financeAdminEmployeeId
            });

        // UPSERT Procurement Manager user - PBKDF2 hash of "Procurement123!"
        await conn.ExecuteAsync(
            @"
            DELETE FROM erp.Users WHERE Email = @email AND TenantId = @tenantId;
            INSERT INTO erp.Users (Id, TenantId, Username, Email, PasswordHash, Role, EmployeeId, CreatedAt)
            VALUES (@id, @tenantId, @username, @email, @hash, @role, @employeeId, SYSUTCDATETIME())",
            new
            {
                id = Guid.NewGuid(),
                tenantId = DemoTenantId,
                username = "procurementmgr",
                email = "procurement@erp.test",
                hash = "pbkdf2:WAPWRvtD4MpzjYAUZAQJrQ==:UuozHsqPbAL3lgvJu6Bz+im1KlojAgPQ5xS9t+VHWjA=",
                role = "ProcurementManager",
                employeeId = procurementManagerEmployeeId
            });

        // UPSERT regular Employee user - PBKDF2 hash of "Employee123!"
        await conn.ExecuteAsync(
            @"
            DELETE FROM erp.Users WHERE Email = @email AND TenantId = @tenantId;
            INSERT INTO erp.Users (Id, TenantId, Username, Email, PasswordHash, Role, EmployeeId, CreatedAt)
            VALUES (@id, @tenantId, @username, @email, @hash, @role, @employeeId, SYSUTCDATETIME())",
            new
            {
                id = Guid.NewGuid(),
                tenantId = DemoTenantId,
                username = "employee",
                email = "employee@erp.test",
                hash = "pbkdf2:HMHBRALNquvGjez9MjX33Q==:VEpmKM76+9lPOtwKX7KKfD96mqjVaF7BFjYWeR5S5LE=",
                role = "Employee",
                employeeId = employeeEmployeeId
            });

        // UPSERT original admin user (super admin) - PBKDF2 hash of "Admin123!"
        await conn.ExecuteAsync(
            @"
            DELETE FROM erp.Users WHERE Email = @email AND TenantId = @tenantId;
            INSERT INTO erp.Users (Id, TenantId, Username, Email, PasswordHash, Role, EmployeeId, CreatedAt)
            VALUES (@id, @tenantId, @username, @email, @hash, @role, @employeeId, SYSUTCDATETIME())",
            new
            {
                id = Guid.NewGuid(),
                tenantId = DemoTenantId,
                username = "admin",
                email = "admin@erp.test",
                hash = "pbkdf2:ABnt4FLr8CQ+sMcVOhzSFw==:/gVz+YZ0KaO2ZryBvo36lXZ5dmpi3ax90jZ+UpyCXkM=",
                role = "Admin",
                employeeId = (Guid?)null
            });
    }

    private static async Task SeedNotifications(IDbConnectionFactory db, Guid tenantId, DateTime now, CancellationToken ct)
    {
        await using var conn = await db.CreateConnectionAsync(ct);
        var existing = await conn.QueryFirstOrDefaultAsync<int>(
            "SELECT COUNT(*) FROM erp.Notifications WHERE TenantId = @t", new { t = tenantId });
        if (existing > 0) return;

        var notifications = new[]
        {
            (title: "Low Stock Alert", msg: "SKU-0012 (Premium Tool 12) is below reorder point. Current: 5, Reorder: 10", type: "StockAlert", severity: "Warning", daysAgo: 1),
            (title: "Low Stock Alert", msg: "SKU-0045 (Industrial Gadget 45) is below reorder point. Current: 3, Reorder: 15", type: "StockAlert", severity: "Warning", daysAgo: 1),
            (title: "Out of Stock", msg: "SKU-0078 (Smart Component 78) is completely out of stock in East Warehouse", type: "StockAlert", severity: "Critical", daysAgo: 0),
            (title: "Expense Claim Approved", msg: "Expense claim EXP-202603-0001 for $450.00 has been approved", type: "Approval", severity: "Info", daysAgo: 2),
            (title: "Purchase Order Received", msg: "PO-202608-0150 from Acme Supplies received at East Warehouse", type: "Procurement", severity: "Info", daysAgo: 3),
            (title: "Leave Request Pending", msg: "New leave request from James Smith requires approval", type: "HR", severity: "Info", daysAgo: 0),
            (title: "Invoice Overdue", msg: "Invoice INV-2026-0042 is 30 days overdue. Amount: $12,500.00", type: "Financial", severity: "Warning", daysAgo: 5),
            (title: "Payroll Completed", msg: "August 2026 payroll run completed. 80 employees paid. Total: $472,000.00", type: "Financial", severity: "Info", daysAgo: 4),
            (title: "New Employee Onboarded", msg: "Emily Roberts has been added to the Engineering department", type: "HR", severity: "Info", daysAgo: 7),
            (title: "Supplier Added", msg: "New supplier 'Quantum Parts Ltd' added to the procurement system", type: "Procurement", severity: "Info", daysAgo: 6),
            (title: "Stock Transfer Complete", msg: "50 units of SKU-0003 transferred from East to West Warehouse", type: "StockAlert", severity: "Info", daysAgo: 2),
            (title: "Budget Threshold Warning", msg: "Marketing Expense has reached 85% of monthly budget allocation", type: "Financial", severity: "Warning", daysAgo: 1),
        };

        foreach (var n in notifications)
        {
            await conn.ExecuteAsync(
                @"INSERT INTO erp.Notifications (Id, TenantId, UserId, Title, Message, Type, Severity, IsRead, CreatedAt)
                  VALUES (NEWID(), @tenantId, NULL, @title, @msg, @type, @severity, @isRead, @createdAt)",
                new { tenantId, title = n.title, msg = n.msg, type = n.type, severity = n.severity,
                      isRead = n.daysAgo > 3, createdAt = now.AddDays(-n.daysAgo) });
        }
    }

    private static async Task SeedAuditLog(IDbConnectionFactory db, Guid tenantId, DateTime now, CancellationToken ct)
    {
        await using var conn = await db.CreateConnectionAsync(ct);
        var existing = await conn.QueryFirstOrDefaultAsync<int>(
            "SELECT COUNT(*) FROM erp.AuditLog WHERE TenantId = @t", new { t = tenantId });
        if (existing > 0) return;

        var entries = new[]
        {
            (action: "Login", entity: "User", entityId: "finance@erp.test", email: "finance@erp.test", daysAgo: 0, newVals: "{\"ip\":\"192.168.1.10\"}"),
            (action: "Create", entity: "Account", entityId: "1000", email: "admin@erp.test", daysAgo: 30, newVals: "{\"code\":\"1000\",\"name\":\"Cash\",\"type\":\"Asset\"}"),
            (action: "Create", entity: "PurchaseOrder", entityId: "PO-202608-0001", email: "procurement@erp.test", daysAgo: 15, newVals: "{\"supplier\":\"Acme Supplies\",\"total\":5200.00}"),
            (action: "Approve", entity: "PurchaseOrder", entityId: "PO-202608-0001", email: "admin@erp.test", daysAgo: 14, newVals: "{\"status\":\"Approved\"}"),
            (action: "Receive", entity: "PurchaseOrder", entityId: "PO-202608-0001", email: "procurement@erp.test", daysAgo: 10, newVals: "{\"status\":\"Received\",\"warehouse\":\"East Warehouse\"}"),
            (action: "Create", entity: "Employee", entityId: "EMP-0081", email: "admin@erp.test", daysAgo: 7, newVals: "{\"name\":\"Emily Roberts\",\"department\":\"Engineering\"}"),
            (action: "Submit", entity: "ExpenseClaim", entityId: "EXP-202608-0001", email: "employee@erp.test", daysAgo: 5, newVals: "{\"amount\":450.00,\"description\":\"Client dinner\"}"),
            (action: "Approve", entity: "ExpenseClaim", entityId: "EXP-202608-0001", email: "finance@erp.test", daysAgo: 4, newVals: "{\"status\":\"Approved\"}"),
            (action: "Pay", entity: "ExpenseClaim", entityId: "EXP-202608-0001", email: "finance@erp.test", daysAgo: 3, newVals: "{\"status\":\"Paid\"}"),
            (action: "Adjust", entity: "StockLevel", entityId: "SKU-0012", email: "admin@erp.test", daysAgo: 2, newVals: "{\"quantity\":-20,\"reason\":\"Damaged goods\"}"),
            (action: "Transfer", entity: "StockLevel", entityId: "SKU-0003", email: "admin@erp.test", daysAgo: 2, newVals: "{\"from\":\"East Warehouse\",\"to\":\"West Warehouse\",\"quantity\":50}"),
            (action: "Create", entity: "LeaveRequest", entityId: "LR-0121", email: "employee@erp.test", daysAgo: 1, newVals: "{\"type\":\"Vacation\",\"days\":5}"),
            (action: "RunPayroll", entity: "PayrollRun", entityId: "PR-202608", email: "finance@erp.test", daysAgo: 4, newVals: "{\"month\":8,\"year\":2026,\"employees\":80,\"total\":472000.00}"),
            (action: "Login", entity: "User", entityId: "admin@erp.test", email: "admin@erp.test", daysAgo: 0, newVals: "{\"ip\":\"192.168.1.1\"}"),
        };

        foreach (var e in entries)
        {
            await conn.ExecuteAsync(
                @"INSERT INTO erp.AuditLog (TenantId, UserId, UserEmail, Action, EntityType, EntityId, OldValues, NewValues, Timestamp)
                  VALUES (@tenantId, NULL, @email, @action, @entity, @entityId, NULL, @newVals, @ts)",
                new { tenantId, email = e.email, action = e.action, entity = e.entity,
                      entityId = e.entityId, newVals = e.newVals, ts = now.AddDays(-e.daysAgo) });
        }
    }
}