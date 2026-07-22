using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Hr;
using ErpSaaSApplication.Inventory;
using ErpSaaSApplication.Procurement;
using ErpSaaSPersistence.Auth;
using ErpSaaSPersistence.Finance;
using ErpSaaSPersistence.Hr;
using ErpSaaSPersistence.Inventory;
using ErpSaaSPersistence.InMemory;
using ErpSaaSPersistence.Procurement;
using Microsoft.Extensions.DependencyInjection;

namespace ErpSaaSPersistence;

/// <summary>
/// Wires persistence-layer implementations into DI. When ERP_USE_INMEMORY=1
/// (dev mode, no SQL Server available) it registers in-memory repositories;
/// otherwise it registers the Dapper/SQL Server repositories.
/// </summary>
public static class PersistenceRegistration
{
    public static IServiceCollection AddPersistence(this IServiceCollection services, string connectionString)
    {
        var useInMemory = string.Equals(
            Environment.GetEnvironmentVariable("ERP_USE_INMEMORY"),
            "1", StringComparison.Ordinal);

        if (useInMemory)
        {
            services.AddSingleton<IAuthStore, InMemoryAuthStore>();
            // Static backing store means each resolved instance shares state.
            services.AddScoped<IAccountRepository, InMemoryAccountRepository>();
            services.AddScoped<IJournalEntryRepository, InMemoryJournalEntryRepository>();
            services.AddScoped<IInvoiceRepository, InMemoryInvoiceRepository>();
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
        return services;
    }
}
