using ErpSaaSApplication.Audit;
using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Notifications;
using ErpSaaSApplication.Procurement;
using ErpSaaSPersistence.Reports;
using ErpSaaSDomain.Audit;
using ErpSaaSDomain.Notifications;
using ErpSaaSPersistence.Audit;
using ErpSaaSPersistence.Auth;
using ErpSaaSPersistence.Finance;
using ErpSaaSPersistence.Hr;
using ErpSaaSPersistence.InMemory;
using ErpSaaSPersistence.Inventory;
using ErpSaaSPersistence.Notifications;
using ErpSaaSPersistence.Procurement;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.DependencyInjection;

namespace ErpSaaSPersistence;

public static class ServiceRegistration
{
    public static IServiceCollection AddPersistence(this IServiceCollection services, string connectionString)
    {
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            services.AddSingleton<IAuthStore, InMemoryAuthStore>();
            // Static backing store means each resolved instance shares state.
            services.AddScoped<IAccountRepository, InMemoryAccountRepository>();
            services.AddScoped<IJournalEntryRepository, InMemoryJournalEntryRepository>();
            services.AddScoped<IInvoiceRepository, InMemoryInvoiceRepository>();
            services.AddScoped<IExpenseClaimRepository, InMemoryExpenseClaimRepository>();
            services.AddScoped<IProductRepository, InMemoryProductRepository>();
            services.AddScoped<IWarehouseRepository, InMemoryWarehouseRepository>();
            services.AddScoped<IStockLevelRepository, InMemoryStockLevelRepository>();
            services.AddScoped<IStockMovementRepository, InMemoryStockMovementRepository>();
            services.AddScoped<ISupplierRepository, InMemorySupplierRepository>();
            services.AddScoped<IPurchaseOrderRepository, InMemoryPurchaseOrderRepository>();
            services.AddScoped<ISupplierCategoryRepository, InMemorySupplierCategoryRepository>();
            services.AddScoped<IDepartmentRepository, InMemoryDepartmentRepository>();
            services.AddScoped<IEmployeeRepository, InMemoryEmployeeRepository>();
            services.AddScoped<ILeaveRequestRepository, InMemoryLeaveRequestRepository>();
            services.AddScoped<IPayrollRunRepository, InMemoryPayrollRunRepository>();
            return services;
        }

        services.AddSingleton<IDbConnectionFactory>(new SqlConnectionFactory(connectionString));
        services.AddSingleton<IAuthStore, SqlAuthStore>();
        // Finance
        services.AddScoped<IAccountRepository, AccountRepository>();
        services.AddScoped<IJournalEntryRepository, JournalEntryRepository>();
        services.AddScoped<IInvoiceRepository, InvoiceRepository>();
        services.AddScoped<IExpenseClaimRepository, ExpenseClaimRepository>();
        // Inventory
        services.AddScoped<IProductRepository, ProductRepository>();
        services.AddScoped<IWarehouseRepository, WarehouseRepository>();
        services.AddScoped<IStockLevelRepository, StockLevelRepository>();
        services.AddScoped<IStockMovementRepository, StockMovementRepository>();
        // Procurement
        services.AddScoped<ISupplierRepository, SupplierRepository>();
        services.AddScoped<IPurchaseOrderRepository, PurchaseOrderRepository>();
        services.AddScoped<ISupplierCategoryRepository, SupplierCategoryRepository>();
        // HR
        services.AddScoped<IDepartmentRepository, DepartmentRepository>();
        services.AddScoped<IEmployeeRepository, EmployeeRepository>();
        services.AddScoped<ILeaveRequestRepository, LeaveRequestRepository>();
        services.AddScoped<IPayrollRunRepository, PayrollRunRepository>();
        // Notifications & Audit
        services.AddScoped<INotificationRepository, NotificationRepository>();
        services.AddScoped<IAuditLogRepository, AuditLogRepository>();

        // Application Services
        services.AddScoped<FinanceService>();
        services.AddScoped<InventoryService>();
        services.AddScoped<ProcurementService>();
        services.AddScoped<HrService>();
        services.AddScoped<ExpenseClaimService>();
        services.AddScoped<NotificationService>();
        services.AddScoped<AuditService>();
        services.AddScoped<ReportService>();

        return services;
    }
}

