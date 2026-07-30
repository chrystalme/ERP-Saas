using System;
using System.Threading.Tasks;
using Xunit;
using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSPersistence.InMemory;
using ErpSaaSPersistence;
using ErpSaaSApplication.Hr;
using ErpSaaSDomain.Hr;
using ErpSaaSDomain.Finance;

namespace ErpSaaSApplication.Tests
{
    public class ExpenseClaimFlowTests
    {
        private readonly Guid Tenant = new Guid("11111111-1111-1111-1111-111111111111");

        [Fact]
        public async Task EndToEnd_ReimbursementFlow_Should_Pass()
        {
            // Arrange - in-memory repositories
            var dbFactory = new InMemoryDbFactory();
            var accountRepo = new InMemoryAccountRepository();
            var journalRepo = new InMemoryJournalEntryRepository();
            var empRepo = new InMemoryEmployeeRepository();
            var expenseRepo = new InMemoryExpenseClaimRepository();

            var financeSvc = new ExpenseClaimService(expenseRepo, accountRepo, empRepo, journalRepo);
            var hrSvc = new HrService(new InMemoryDepartmentRepository(), empRepo, new InMemoryLeaveRequestRepository(), new InMemoryPayrollRunRepository());

            // Seed employee and accounts
            var emp = new Employee(Tenant, "EMP-TEST", "Test Employee", 3000m);
            InMemoryStore.Put(emp);

            var expenseAccount = new Account(Tenant, "5200", "Salaries Expense", AccountType.Expense, "USD");
            InMemoryStore.Put(expenseAccount);
            var cash = new Account(Tenant, "1000", "Cash", AccountType.Asset, "USD");
            InMemoryStore.Put(cash);

            // Act - create claim, add line, submit, approve, pay
            var claimDto = await financeSvc.CreateAsync(Tenant, emp.Id, DateTime.UtcNow, "Team lunch", "USD", 1.0m);
            var lineDto = await financeSvc.AddLineAsync(Tenant, claimDto.Id, new AddExpenseClaimLineDto(expenseAccount.Id, DateTime.UtcNow, "Lunch", 150m, "USD", 1.0m, null));
            var submitted = await financeSvc.SubmitAsync(Tenant, claimDto.Id);
            var approved = await financeSvc.ApproveAsync(Tenant, claimDto.Id, emp.Id);
            var paid = await financeSvc.PayAsync(Tenant, claimDto.Id);

            // Assert
            Assert.Equal("Submitted", submitted.Status);
            Assert.Equal("Approved", approved.Status);
            Assert.Equal("Paid", paid.Status);

            // Check journal created and posted
            var journals = InMemoryStore.All<JournalEntry>(Tenant);
            Assert.Contains(journals, j => j.Reference == $"EXP-{claimDto.ClaimNumber}" && j.Status == JournalStatus.Posted);
        }
    }
}
