-- Clear all ERP tables in FK-safe order so SeedData regenerates fresh.
-- Run inside the ErpSaas database.
SET NOCOUNT ON;
DELETE FROM erp.JournalLines;
DELETE FROM erp.JournalEntries;
DELETE FROM erp.StockMovements;
DELETE FROM erp.StockLevels;
DELETE FROM erp.PurchaseOrderLines;
DELETE FROM erp.PurchaseOrders;
DELETE FROM erp.Invoices;
DELETE FROM erp.LeaveRequests;
DELETE FROM erp.PayrollRuns;
DELETE FROM erp.Employees;
DELETE FROM erp.Departments;
DELETE FROM erp.Suppliers;
DELETE FROM erp.Products;
DELETE FROM erp.Warehouses;
DELETE FROM erp.Accounts;
DELETE FROM erp.Users;
DELETE FROM erp.Tenants;
PRINT 'All ERP tables cleared.';
