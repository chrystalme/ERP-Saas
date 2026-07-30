using System;
using System.Threading.Tasks;
using Xunit;
using Dapper;
using Microsoft.Data.SqlClient;
using ErpSaaSPersistence;
using ErpSaaSPersistence.Hr;
using ErpSaaSApplication.Finance;
using ErpSaaSPersistence.Finance;
using ErpSaaSApplication.Hr;
using ErpSaaSDomain.Hr;
using ErpSaaSDomain.Finance;

namespace ErpSaaSApi.IntegrationTests
{
    public class ExpenseClaimIntegrationTests : IAsyncLifetime
    {
        private readonly string _conn = Environment.GetEnvironmentVariable("ERP_SAAS_CONNSTR")
            ?? "Server=localhost;Database=ErpSaas;User Id=sa;Password=YourStrong!Passw0rd;TrustServerCertificate=true;";

        public Task InitializeAsync() => Task.CompletedTask;
        public Task DisposeAsync() => Task.CompletedTask;

        [Fact]
        public async Task ReimbursementFlow_SQL_Persists()
        {
            await using var conn = new SqlConnection(_conn);
            await conn.OpenAsync();

            // Create a tenant id used by app seed (demo tenant already exists in seed)
            var tenant = new Guid("11111111-1111-1111-1111-111111111111");

            // Create employee via repo
            var empRepo = new ErpSaaSPersistence.Hr.EmployeeRepository(new SqlConnectionFactory(_conn));
            var emp = new Employee(tenant, "EMP-INT-01", "Integration Employee", 3000m);
            await empRepo.AddAsync(emp);

            // Create accounts
            var accRepo = new ErpSaaSPersistence.Finance.AccountRepository(new SqlConnectionFactory(_conn));
            var expenseAcct = new Account(tenant, "5200-INT", "Salaries Expense INT", AccountType.Expense, "USD");
            var cashAcct = new Account(tenant, "1000-INT", "Cash INT", AccountType.Asset, "USD");
            await accRepo.AddAsync(expenseAcct);
            await accRepo.AddAsync(cashAcct);

            // Create service instances using SQL-backed repos
            var expenseRepo = new ErpSaaSPersistence.Finance.ExpenseClaimRepository(new SqlConnectionFactory(_conn));
            var journalRepo = new ErpSaaSPersistence.Finance.JournalEntryRepository(new SqlConnectionFactory(_conn));
            var financeSvc = new ErpSaaSApplication.Finance.ExpenseClaimService(expenseRepo, accRepo, new ErpSaaSPersistence.Hr.EmployeeRepository(new SqlConnectionFactory(_conn)), journalRepo);

            // Flow: create, add line, submit, approve, pay
            var claim = await financeSvc.CreateAsync(tenant, emp.Id, DateTime.UtcNow, "Conference travel", "USD", 1.0m);
            await financeSvc.AddLineAsync(tenant, claim.Id, new ErpSaaSApplication.Finance.Dtos.AddExpenseClaimLineDto(expenseAcct.Id, DateTime.UtcNow, "Flight", 500m, "USD", 1.0m, null));
            await financeSvc.SubmitAsync(tenant, claim.Id);
            await financeSvc.ApproveAsync(tenant, claim.Id, emp.Id);
            await financeSvc.PayAsync(tenant, claim.Id);

            // Verify persisted state
            var persisted = await expenseRepo.GetByIdAsync(claim.Id, tenant);
            Assert.NotNull(persisted);
            Assert.Equal(ErpSaaSDomain.Finance.ExpenseClaimStatus.Paid, persisted.Status);

            var journals = await journalRepo.GetPostedAsync(tenant);
            Assert.Contains(journals, j => j.Reference == $"EXP-{claim.ClaimNumber}" && j.Status == JournalStatus.Posted);
        }
    }
}
