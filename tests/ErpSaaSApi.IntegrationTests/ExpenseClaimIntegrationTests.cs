using System;
using System.Threading.Tasks;
using Dapper;
using ErpSaaSApplication.Finance;
using ErpSaaSDomain.Finance;
using ErpSaaSDomain.Hr;
using ErpSaaSPersistence;
using ErpSaaSPersistence.Finance;
using ErpSaaSPersistence.Hr;
using Microsoft.Data.SqlClient;
using Xunit;

namespace ErpSaaSApi.IntegrationTests;

public class ExpenseClaimIntegrationTests : IAsyncLifetime
{
    private readonly string _conn = Environment.GetEnvironmentVariable("ERP_SAAS_CONNSTR")
        ?? "Server=localhost,1435;Database=ErpSaas;User Id=sa;Password=REPLACE_WITH_LOCAL_SA_PASSWORD;TrustServerCertificate=True;";

    public Task InitializeAsync() => Task.CompletedTask;
    public Task DisposeAsync() => Task.CompletedTask;

    [Fact]
    public async Task ReimbursementFlow_SQL_Persists()
    {
        // Use a fresh tenant each run so accounts/employee codes never collide
        // with rows left by a previous run (mirrors CrossModuleIntegrationTests).
        var tenant = Guid.NewGuid();

        // Create employee via repo
        var empRepo = new EmployeeRepository(new SqlConnectionFactory(_conn));
        var emp = new Employee(tenant, "EMP-INT-01", "Integration Employee", 3000m);
        await empRepo.AddAsync(emp);

        // Create accounts. PayAsync requires a cash (Asset) account whose code is "1000".
        var accRepo = new AccountRepository(new SqlConnectionFactory(_conn));
        var expenseAcct = new Account(tenant, "5200-INT", "Salaries Expense INT", AccountType.Expense, "USD");
        var cashAcct = new Account(tenant, "1000", "Cash INT", AccountType.Asset, "USD");
        await accRepo.AddAsync(expenseAcct);
        await accRepo.AddAsync(cashAcct);

        // Create service instances using SQL-backed repos
        var expenseRepo = new ExpenseClaimRepository(new SqlConnectionFactory(_conn));
        var journalRepo = new JournalEntryRepository(new SqlConnectionFactory(_conn));
        var financeSvc = new ExpenseClaimService(expenseRepo, accRepo, new EmployeeRepository(new SqlConnectionFactory(_conn)), journalRepo);

        // Flow: create, add line, submit, approve, pay
        var claim = await financeSvc.CreateAsync(tenant, emp.Id, DateTime.UtcNow, "Conference travel", "USD", 1.0m);
        await financeSvc.AddLineAsync(tenant, claim.Id, new ErpSaaSApplication.Finance.Dtos.AddExpenseClaimLineDto(expenseAcct.Id, DateTime.UtcNow, "Flight", 500m, "USD", 1.0m, null));
        await financeSvc.SubmitAsync(tenant, claim.Id);
        await financeSvc.ApproveAsync(tenant, claim.Id, emp.Id);
        await financeSvc.PayAsync(tenant, claim.Id);

        // Verify persisted state
        var persisted = await expenseRepo.GetByIdAsync(claim.Id, tenant);
        Assert.NotNull(persisted);
        Assert.Equal(ExpenseClaimStatus.Paid, persisted.Status);

        var journals = await journalRepo.GetPostedAsync(tenant);
        Assert.Contains(journals, j => j.Reference == $"EXP-{claim.ClaimNumber}" && j.Status == JournalStatus.Posted);
    }
}