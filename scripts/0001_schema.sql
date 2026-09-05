-- ERP SaaS — SQL Server schema (idempotent). Run against a fresh or existing DB.
-- No EF: this script is the source of truth for the schema.

IF NOT EXISTS (SELECT * FROM sys.schemas WHERE name = 'erp')
    EXEC('CREATE SCHEMA erp');
GO

-- Tenant (SaaS root)
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Tenants' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Tenants (
    Id         UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    Name       NVARCHAR(200) NOT NULL,
    CreatedAt  DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- ============ HR ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Departments' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Departments (
    Id          UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId    UNIQUEIDENTIFIER NOT NULL,
    Name        NVARCHAR(200) NOT NULL,
    CreatedAt   DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt   DATETIME2 NULL
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Employees' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Employees (
    Id              UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId        UNIQUEIDENTIFIER NOT NULL,
    EmployeeNumber  NVARCHAR(50) NOT NULL,
    FullName        NVARCHAR(200) NOT NULL,
    DepartmentId    UNIQUEIDENTIFIER NULL,
    MonthlySalary   DECIMAL(18,2) NOT NULL,
    HireDate        DATETIME2 NOT NULL,
    CreatedAt       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt       DATETIME2 NULL
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'LeaveRequests' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.LeaveRequests (
    Id          UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId    UNIQUEIDENTIFIER NOT NULL,
    EmployeeId  UNIQUEIDENTIFIER NOT NULL,
    StartDate   DATETIME2 NOT NULL,
    EndDate     DATETIME2 NOT NULL,
    Reason      NVARCHAR(500) NOT NULL,
    Status      INT NOT NULL,
    CreatedAt   DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt   DATETIME2 NULL,
    CONSTRAINT FK_Leave_Employees FOREIGN KEY (EmployeeId) REFERENCES erp.Employees(Id)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PayrollRuns' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.PayrollRuns (
    Id            UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId      UNIQUEIDENTIFIER NOT NULL,
    PeriodMonth   INT NOT NULL,
    PeriodYear    INT NOT NULL,
    EmployeeCount INT NOT NULL,
    TotalPaid     DECIMAL(18,2) NOT NULL,
    RunOn         DATETIME2 NOT NULL,
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- ============ FINANCE ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Accounts' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Accounts (
    Id            UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId      UNIQUEIDENTIFIER NOT NULL,
    Code          NVARCHAR(20) NOT NULL,
    Name          NVARCHAR(200) NOT NULL,
    Type          INT NOT NULL,
    CurrencyCode  NVARCHAR(3) NOT NULL DEFAULT 'USD',
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt     DATETIME2 NULL,
    CONSTRAINT UQ_Account_Tenant_Code UNIQUE (TenantId, Code)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'JournalEntries' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.JournalEntries (
    Id             UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId       UNIQUEIDENTIFIER NOT NULL,
    EntryDate      DATETIME2 NOT NULL,
    Reference      NVARCHAR(100) NOT NULL,
    Description    NVARCHAR(500) NOT NULL,
    CurrencyCode   NVARCHAR(3) NOT NULL DEFAULT 'USD',
    ExchangeRate   DECIMAL(18,6) NOT NULL DEFAULT 1,
    Status         INT NOT NULL,
    CreatedAt      DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt      DATETIME2 NULL
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'JournalLines' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.JournalLines (
    Id               UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    JournalEntryId   UNIQUEIDENTIFIER NOT NULL,
    AccountId        UNIQUEIDENTIFIER NOT NULL,
    Amount           DECIMAL(18,2) NOT NULL,
    Side             INT NOT NULL,
    CONSTRAINT FK_JournalLines_Entries FOREIGN KEY (JournalEntryId) REFERENCES erp.JournalEntries(Id)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Invoices' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Invoices (
    Id              UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId        UNIQUEIDENTIFIER NOT NULL,
    InvoiceNumber   NVARCHAR(50) NOT NULL,
    PartyId         UNIQUEIDENTIFIER NULL,
    Amount          DECIMAL(18,2) NOT NULL,
    CurrencyCode    NVARCHAR(3) NOT NULL DEFAULT 'USD',
    ExchangeRate    DECIMAL(18,6) NOT NULL DEFAULT 1,
    IssuedOn        DATETIME2 NOT NULL,
    Status          INT NOT NULL,
    CreatedAt       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt       DATETIME2 NULL
);
GO

-- ============ EXPENSE CLAIMS ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ExpenseClaims' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.ExpenseClaims (
    Id              UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId        UNIQUEIDENTIFIER NOT NULL,
    EmployeeId      UNIQUEIDENTIFIER NOT NULL,
    ClaimNumber     NVARCHAR(50) NOT NULL,
    ClaimDate       DATETIME2 NOT NULL,
    Description     NVARCHAR(500) NOT NULL,
    TotalAmount     DECIMAL(18,2) NOT NULL DEFAULT 0,
    CurrencyCode    NVARCHAR(3) NOT NULL DEFAULT 'USD',
    ExchangeRate    DECIMAL(18,6) NOT NULL DEFAULT 1,
    Status          INT NOT NULL DEFAULT 0,
    ApprovedById    UNIQUEIDENTIFIER NULL,
    ApprovedAt      DATETIME2 NULL,
    RejectionReason NVARCHAR(500) NULL,
    CreatedAt       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt       DATETIME2 NULL,
    CONSTRAINT UQ_ExpenseClaim_Tenant_Number UNIQUE (TenantId, ClaimNumber),
    CONSTRAINT FK_ExpenseClaim_Employee FOREIGN KEY (EmployeeId) REFERENCES erp.Employees(Id)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'ExpenseClaimLines' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.ExpenseClaimLines (
    Id                  UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    ExpenseClaimId      UNIQUEIDENTIFIER NOT NULL,
    ExpenseAccountId    UNIQUEIDENTIFIER NOT NULL,
    ExpenseDate         DATETIME2 NOT NULL,
    Description         NVARCHAR(500) NOT NULL,
    Amount              DECIMAL(18,2) NOT NULL,
    CurrencyCode        NVARCHAR(3) NOT NULL DEFAULT 'USD',
    ExchangeRate        DECIMAL(18,6) NOT NULL DEFAULT 1,
    AmountBaseCurrency  DECIMAL(18,2) NOT NULL,
    ReceiptReference    NVARCHAR(100) NULL,
    CONSTRAINT FK_ExpenseClaimLine_Claim FOREIGN KEY (ExpenseClaimId) REFERENCES erp.ExpenseClaims(Id),
    CONSTRAINT FK_ExpenseClaimLine_Account FOREIGN KEY (ExpenseAccountId) REFERENCES erp.Accounts(Id)
);
GO

-- ============ INVENTORY ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Products' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Products (
    Id               UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId         UNIQUEIDENTIFIER NOT NULL,
    Sku              NVARCHAR(50) NOT NULL,
    Name             NVARCHAR(200) NOT NULL,
    Description      NVARCHAR(500) NULL,
    UnitOfMeasure    NVARCHAR(20) NOT NULL DEFAULT 'EA',
    DefaultReorderPoint INT NULL,
    DefaultMaxLevel  INT NULL,
    StandardCost     DECIMAL(18,6) NULL,
    CreatedAt        DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt        DATETIME2 NULL,
    CONSTRAINT UQ_Product_Tenant_Sku UNIQUE (TenantId, Sku)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Warehouses' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Warehouses (
    Id          UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId    UNIQUEIDENTIFIER NOT NULL,
    Code        NVARCHAR(20) NOT NULL,
    Name        NVARCHAR(200) NOT NULL,
    Location    NVARCHAR(200) NULL,
    CreatedAt   DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt   DATETIME2 NULL,
    CONSTRAINT UQ_Warehouse_Tenant_Code UNIQUE (TenantId, Code)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StockLevels' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.StockLevels (
    Id           UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId     UNIQUEIDENTIFIER NOT NULL,
    ProductId    UNIQUEIDENTIFIER NOT NULL,
    WarehouseId  UNIQUEIDENTIFIER NOT NULL,
    Quantity     INT NOT NULL DEFAULT 0,
    ReorderPoint INT NULL,
    MaxLevel     INT NULL,
    AverageCost  DECIMAL(18,6) NOT NULL DEFAULT 0,
    CONSTRAINT UQ_Stock_Tenant_Product_WH UNIQUE (TenantId, ProductId, WarehouseId)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'StockMovements' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.StockMovements (
    Id              UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId        UNIQUEIDENTIFIER NOT NULL,
    ProductId       UNIQUEIDENTIFIER NOT NULL,
    FromWarehouseId UNIQUEIDENTIFIER NULL,
    ToWarehouseId   UNIQUEIDENTIFIER NULL,
    Quantity        INT NOT NULL,
    Type            INT NOT NULL,
    Reference       NVARCHAR(100) NULL,
    OccurredOn      DATETIME2 NOT NULL
);
GO

-- ============ SUPPLIER CATEGORIES ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SupplierCategories' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.SupplierCategories (
    Id                UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId          UNIQUEIDENTIFIER NOT NULL,
    Name              NVARCHAR(200) NOT NULL,
    Description       NVARCHAR(500) NULL,
    ParentCategoryId  UNIQUEIDENTIFIER NULL,
    DisplayOrder      INT NOT NULL DEFAULT 0,
    CreatedAt         DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt         DATETIME2 NULL,
    CONSTRAINT FK_SupplierCategories_Parent FOREIGN KEY (ParentCategoryId) REFERENCES erp.SupplierCategories(Id)
);
GO

-- ============ PROCUREMENT ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Suppliers' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Suppliers (
    Id            UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId      UNIQUEIDENTIFIER NOT NULL,
    Name          NVARCHAR(200) NOT NULL,
    ContactEmail  NVARCHAR(200) NULL,
    CategoryId    UNIQUEIDENTIFIER NULL,
    CreatedAt     DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt     DATETIME2 NULL
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PurchaseOrders' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.PurchaseOrders (
    Id                  UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId            UNIQUEIDENTIFIER NOT NULL,
    PoNumber            NVARCHAR(50) NOT NULL,
    SupplierId          UNIQUEIDENTIFIER NOT NULL,
    Status              INT NOT NULL,
    OrderDate           DATETIME2 NOT NULL,
    ExpectedReceiptDate DATETIME2 NULL,
    CurrencyCode        NVARCHAR(3) NOT NULL DEFAULT 'USD',
    ExchangeRate        DECIMAL(18,6) NOT NULL DEFAULT 1.0,
    CreatedAt           DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
    UpdatedAt           DATETIME2 NULL,
    CONSTRAINT FK_PO_Suppliers FOREIGN KEY (SupplierId) REFERENCES erp.Suppliers(Id)
);
GO

IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'PurchaseOrderLines' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.PurchaseOrderLines (
    Id               UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    PurchaseOrderId  UNIQUEIDENTIFIER NOT NULL,
    ProductId        UNIQUEIDENTIFIER NOT NULL,
    Quantity         INT NOT NULL,
    UnitPrice        DECIMAL(18,2) NOT NULL,
    CONSTRAINT FK_POLines_PO FOREIGN KEY (PurchaseOrderId) REFERENCES erp.PurchaseOrders(Id)
);
GO

-- ============ AUTH / USERS ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users' AND schema_id = SCHEMA_ID('erp'))
    EXEC('CREATE TABLE erp.Users (
        Id           UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        TenantId     UNIQUEIDENTIFIER NOT NULL,
        Username     NVARCHAR(100) NOT NULL,
        Email        NVARCHAR(255) NOT NULL,
        PasswordHash NVARCHAR(500) NOT NULL,
        Role         NVARCHAR(50) NOT NULL DEFAULT ''user'',
        EmployeeId   UNIQUEIDENTIFIER NULL,
        CreatedAt    DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CONSTRAINT UQ_User_Tenant_Email UNIQUE (TenantId, Email),
        CONSTRAINT UQ_User_Tenant_Username UNIQUE (TenantId, Username),
        CONSTRAINT FK_User_Employee FOREIGN KEY (EmployeeId) REFERENCES erp.Employees(Id)
    )');
GO

-- KYC profile: one per tenant (business entity). Captured at registration.
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'KycProfiles' AND schema_id = SCHEMA_ID('erp'))
    EXEC('CREATE TABLE erp.KycProfiles (
        Id                 UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        TenantId           UNIQUEIDENTIFIER NOT NULL,
        LegalEntityName    NVARCHAR(200) NOT NULL,
        EntityType         NVARCHAR(50)  NOT NULL,
        RegistrationNumber NVARCHAR(100) NOT NULL,
        CountryOfIncorp    NVARCHAR(2)   NOT NULL,
        RegisteredAddress  NVARCHAR(300) NOT NULL,
        EstablishedDate    DATE          NULL,
        RepFullName        NVARCHAR(200) NOT NULL,
        RepEmail           NVARCHAR(200) NOT NULL,
        RepPhone           NVARCHAR(50)  NOT NULL,
        RepIdType          NVARCHAR(50)  NOT NULL,
        RepIdNumber        NVARCHAR(100) NOT NULL,
        IsPep              BIT           NOT NULL DEFAULT 0,
        AcceptedTerms      BIT           NOT NULL DEFAULT 0,
        KycStatus          NVARCHAR(20)  NOT NULL DEFAULT ''Pending'',
        CreatedAt          DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt          DATETIME2 NULL,
        CONSTRAINT UQ_Kyc_Tenant UNIQUE (TenantId)
    )');
GO

-- ============ AUDIT LOG ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'AuditLog' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.AuditLog (
    Id          BIGINT IDENTITY PRIMARY KEY,
    TenantId    UNIQUEIDENTIFIER NOT NULL,
    UserId      UNIQUEIDENTIFIER NULL,
    UserEmail   NVARCHAR(255) NULL,
    Action      NVARCHAR(50)  NOT NULL,
    EntityType  NVARCHAR(100) NOT NULL,
    EntityId    NVARCHAR(100) NOT NULL,
    OldValues   NVARCHAR(MAX) NULL,
    NewValues   NVARCHAR(MAX) NULL,
    IpAddress   NVARCHAR(45)  NULL,
    Timestamp   DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO

-- ============ NOTIFICATIONS ============
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Notifications' AND schema_id = SCHEMA_ID('erp'))
CREATE TABLE erp.Notifications (
    Id              UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
    TenantId        UNIQUEIDENTIFIER NOT NULL,
    UserId          UNIQUEIDENTIFIER NULL,
    Title           NVARCHAR(200)    NOT NULL,
    Message         NVARCHAR(MAX)    NOT NULL,
    Type            NVARCHAR(50)     NOT NULL,
    Severity        NVARCHAR(20)     NOT NULL DEFAULT 'Info',
    ReferenceType   NVARCHAR(100)    NULL,
    ReferenceId     NVARCHAR(100)    NULL,
    IsRead          BIT NOT NULL DEFAULT 0,
    CreatedAt       DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
);
GO