import axios from "axios";

export const api = axios.create({
  baseURL: "/api",
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("erp_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401 && typeof window !== "undefined") {
      localStorage.removeItem("erp_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

// Types
export interface Account {
  id: string;
  code: string;
  name: string;
  type: "Asset" | "Liability" | "Equity" | "Revenue" | "Expense";
  currencyCode: string;
  parentAccountId?: string | null;
  isActive: boolean;
}

export interface CreateAccountDto {
  code: string;
  name: string;
  type: "Asset" | "Liability" | "Equity" | "Revenue" | "Expense";
  currencyCode: string;
  parentAccountId?: string;
}

export interface JournalEntry {
  id: string;
  entryDate: string;
  description: string;
  reference: string;
  lines: JournalEntryLine[];
  isPosted: boolean;
  createdAt: string;
}

export interface JournalEntryLine {
  id: string;
  accountId: string;
  accountCode?: string;
  accountName?: string;
  description: string;
  amount: number;
  currencyCode: string;
  exchangeRate: number;
  amountBaseCurrency: number;
}

export interface CreateJournalEntryDto {
  entryDate: string;
  description: string;
  reference: string;
  lines: CreateJournalEntryLineDto[];
}

export interface CreateJournalEntryLineDto {
  accountId: string;
  description: string;
  amount: number;
  currencyCode: string;
  exchangeRate: number;
}

export interface PostJournalEntryDto {
  entryId: string;
  postedBy: string;
}

export interface MonthlyAggregate {
  year: number;
  month: number;
  revenue: number;
  expense: number;
}

export interface DashboardSummary {
  kpis: {
    accountCount: number;
    productCount: number;
    warehouseCount: number;
    supplierCount: number;
    openPoCount: number;
    employeeCount: number;
    departmentCount: number;
    pendingLeaveCount: number;
  };
  monthlySeries: { month: string; revenue: number; expense: number }[];
  expenseBreakdown: { account: string; type: string; amount?: number }[];
  moduleActivity: {
    finance: number;
    inventory: number;
    procurement: number;
    hr: number;
  };
  recentActivity: RecentActivityItem[];
}

export interface RecentActivityItem {
  type: string;
  date: string;
  description: string;
  reference: string;
  amount: number | null;
  id?: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  unitOfMeasure: string;
  standardCost?: number | null;
  defaultReorderPoint?: number | null;
  defaultMaxLevel?: number | null;
  createdAt: string;
}

export interface CreateProductDto {
  sku: string;
  name: string;
  description?: string;
  unitOfMeasure: string;
  standardCost: number;
}

export interface Warehouse {
  id: string;
  code: string;
  name: string;
  address?: string;
  isActive: boolean;
}

export interface CreateWarehouseDto {
  code: string;
  name: string;
  address?: string;
}

export interface StockLevel {
  productId: string;
  productSku: string;
  productName: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  quantityOnHand: number;
  quantityReserved: number;
  quantityAvailable: number;
  averageCost: number;
}

export interface StockLevelDetail {
  productId: string;
  productSku: string;
  productName: string;
  unitOfMeasure: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  quantity: number;
  reorderPoint?: number | null;
  maxLevel?: number | null;
  averageCost: number;
  totalValue: number;
  status: string;
}

export interface AdjustStockDto {
  productId: string;
  warehouseId: string;
  delta: number;
  reference?: string;
}

export interface TransferStockDto {
  productId: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  quantity: number;
  reference?: string;
}

export interface Supplier {
  id: string;
  name: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  categoryId?: string;
  categoryName?: string;
  isActive: boolean;
}

export interface SupplierCategory {
  id: string;
  name: string;
  parentCategoryId?: string | null;
  parentCategoryName?: string;
  isActive: boolean;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  unitOfMeasure: string;
  standardCost?: number | null;
  defaultReorderPoint?: number | null;
  defaultMaxLevel?: number | null;
  createdAt: string;
}

export interface CreateSupplierDto {
  name: string;
  contactEmail?: string;
  contactPhone?: string;
  address?: string;
  categoryId?: string;
}

export interface CreateSupplierCategoryDto {
  name: string;
  parentCategoryId?: string;
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  poNumber: string;
  status: "Draft" | "Approved" | "Received" | "Cancelled";
  orderDate: string;
  expectedReceiptDate?: string;
  currencyCode: string;
  exchangeRate: number;
  lines: PurchaseOrderLine[];
  createdAt: string;
}

export interface PurchaseOrderLine {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  quantityOrdered: number;
  quantityReceived: number;
  unitPrice: number;
  currencyCode: string;
}

export interface CreatePurchaseOrderDto {
  supplierId: string;
  currencyCode: string;
  exchangeRate: number;
  expectedReceiptDate?: string;
  lines: CreatePurchaseOrderLineDto[];
}

export interface CreatePurchaseOrderLineDto {
  productId: string;
  quantityOrdered: number;
  unitPrice: number;
  currencyCode: string;
}

export interface ReceivePoDto {
  poId: string;
  lineId: string;
  quantityReceived: number;
  unitCost: number;
}

export interface Employee {
  id: string;
  employeeNumber: string;
  fullName: string;
  email?: string;
  phone?: string;
  departmentId?: string;
  departmentName?: string;
  position?: string;
  hireDate: string;
  monthlySalary: number;
  currencyCode: string;
  isActive: boolean;
}

export interface CreateEmployeeDto {
  employeeNumber: string;
  fullName: string;
  email?: string;
  phone?: string;
  departmentId?: string;
  position?: string;
  hireDate: string;
  monthlySalary: number;
  currencyCode: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  parentDepartmentId?: string | null;
  parentDepartmentName?: string;
  isActive: boolean;
}

export interface CreateDepartmentDto {
  name: string;
  code: string;
  parentDepartmentId?: string;
}

export interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  leaveType?: "Annual" | "Sick" | "Unpaid" | "Other";
  startDate: string;
  endDate: string;
  daysRequested: number;
  status: "Pending" | "Approved" | "Rejected";
  reason?: string;
  requestedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface CreateLeaveRequestDto {
  employeeId: string;
  leaveType: "Annual" | "Sick" | "Unpaid" | "Other";
  startDate: string;
  endDate: string;
  reason?: string;
}

export interface ReviewLeaveRequestDto {
  leaveRequestId: string;
  status: "Approved" | "Rejected";
  reviewedBy: string;
}

export interface ExpenseClaim {
  id: string;
  claimNumber: string;
  employeeId: string;
  employeeName: string;
  claimDate: string;
  description: string;
  totalAmount: number;
  currencyCode: string;
  exchangeRate: number;
  status: "Draft" | "Submitted" | "Approved" | "Rejected" | "Paid";
  approvedById?: string;
  approvedByName?: string;
  approvedAt?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt?: string;
  lines: ExpenseClaimLine[];
}

export interface ExpenseClaimLine {
  id: string;
  expenseAccountId: string;
  expenseAccountCode: string;
  expenseAccountName: string;
  expenseDate: string;
  description: string;
  amount: number;
  currencyCode: string;
  exchangeRate: number;
  amountBaseCurrency: number;
  receiptReference?: string;
}

export interface CreateExpenseClaimDto {
  employeeId: string;
  claimDate: string;
  description: string;
  currencyCode: string;
  exchangeRate: number;
}

export interface UpdateExpenseClaimDto {
  employeeId: string;
  claimDate: string;
  description: string;
  currencyCode: string;
  exchangeRate: number;
}

export interface AddExpenseClaimLineDto {
  expenseAccountId: string;
  expenseDate: string;
  description: string;
  amount: number;
  currencyCode: string;
  exchangeRate: number;
  receiptReference?: string;
}

export interface ExpenseClaimSummaryDto {
  totalClaims: number;
  pendingApproval: number;
  totalPendingAmount: number;
  totalApprovedAmount: number;
  totalPaidAmount: number;
}

export interface AskForDetailsDto {
  detailsRequest: string;
}

export interface HrDashboardDto {
  totalEmployees: number;
  totalDepartments: number;
  pendingLeaves: number;
  employeesByDepartment: { department: string; count: number }[];
  leaveBalance: { employeeId: string; employeeName: string; balance: number }[];
}

// API functions
export const financeApi = {
  listAccounts: () => api.get<Account[]>("/finance/accounts"),
  createAccount: (dto: CreateAccountDto) => api.post<Account>("/finance/accounts", dto),
  listPostedEntries: () => api.get<JournalEntry[]>("/finance/journal-entries/posted"),
  createJournalEntry: (dto: CreateJournalEntryDto) => api.post<JournalEntry>("/finance/journal-entries", dto),
  postJournalEntry: (dto: PostJournalEntryDto) => api.post("/finance/journal-entries/post", dto),
  getMonthlyAggregates: () => api.get<MonthlyAggregate[]>("/finance/monthly-aggregates"),
  getDashboardSummary: () => api.get<DashboardSummary>("/dashboard/summary"),
  // Expense Claims
  listExpenseClaims: (status?: string) => api.get<ExpenseClaim[]>("/finance/expense-claims", { params: { status } }),
  getExpenseClaim: (id: string) => api.get<ExpenseClaim>(`/finance/expense-claims/${id}`),
  updateExpenseClaim: (id: string, dto: UpdateExpenseClaimDto) => api.put<ExpenseClaim>(`/finance/expense-claims/${id}`, dto),
  createExpenseClaim: (dto: CreateExpenseClaimDto) => api.post<ExpenseClaim>("/finance/expense-claims", dto),
  addExpenseClaimLine: (claimId: string, dto: AddExpenseClaimLineDto) => api.post<ExpenseClaimLine>(`/finance/expense-claims/${claimId}/lines`, dto),
  submitExpenseClaim: (id: string) => api.post<ExpenseClaim>(`/finance/expense-claims/${id}/submit`),
  approveExpenseClaim: (id: string) => api.post<ExpenseClaim>(`/finance/expense-claims/${id}/approve`),
  rejectExpenseClaim: (id: string, reason: string) => api.post<ExpenseClaim>(`/finance/expense-claims/${id}/reject`, { reason }),
  askForDetails: (id: string, detailsRequest: string) => api.post<ExpenseClaim>(`/finance/expense-claims/${id}/ask-details`, { detailsRequest }),
  payExpenseClaim: (id: string) => api.post<ExpenseClaim>(`/finance/expense-claims/${id}/pay`),
  getExpenseClaimsSummary: () => api.get<ExpenseClaimSummaryDto>("/finance/expense-claims/summary"),
  getMyExpenseClaims: () => api.get<ExpenseClaim[]>("/finance/expense-claims/employee"),
};

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  fromWarehouseId?: string;
  fromWarehouseName?: string;
  toWarehouseId?: string;
  toWarehouseName?: string;
  quantity: number;
  type: string;
  reference?: string;
  occurredOn: string;
}

export interface NotificationItem {
  id: string;
  tenantId: string;
  userId?: string;
  title: string;
  message: string;
  type: string;
  severity: string;
  referenceType?: string;
  referenceId?: string;
  isRead: boolean;
  createdAt: string;
}

export interface TrialBalanceRow {
  accountCode: string;
  accountName: string;
  accountType: string;
  debitTotal: number;
  creditTotal: number;
  balance: number;
}

export interface TrialBalanceDto {
  rows: TrialBalanceRow[];
  totalDebits: number;
  totalCredits: number;
}

export interface BalanceSheetLineItem {
  accountCode: string;
  accountName: string;
  balance: number;
}

export interface BalanceSheetDto {
  assets: BalanceSheetLineItem[];
  liabilities: BalanceSheetLineItem[];
  equity: BalanceSheetLineItem[];
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
}

export interface IncomeStatementLineItem {
  accountCode: string;
  accountName: string;
  amount: number;
}

export interface IncomeStatementDto {
  revenue: IncomeStatementLineItem[];
  expenses: IncomeStatementLineItem[];
  totalRevenue: number;
  totalExpenses: number;
  netIncome: number;
}

export interface AuditLogItem {
  id: number;
  tenantId: string;
  userId?: string;
  userEmail?: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValues?: string;
  newValues?: string;
  ipAddress?: string;
  timestamp: string;
}

export const inventoryApi = {
  listProducts: () => api.get<Product[]>("/inventory/products"),
  createProduct: (dto: CreateProductDto) => api.post<Product>("/inventory/products", dto),
  listWarehouses: () => api.get<Warehouse[]>("/inventory/warehouses"),
  createWarehouse: (dto: CreateWarehouseDto) => api.post<Warehouse>("/inventory/warehouses", dto),
  getStockLevels: () => api.get<StockLevelDetail[]>("/inventory/stock-levels"),
  adjustStock: (dto: AdjustStockDto) => api.post("/inventory/adjust", dto),
  transferStock: (dto: TransferStockDto) => api.post("/inventory/transfer", dto),
  getMovements: (startDate?: string, endDate?: string) =>
    api.get<StockMovement[]>("/reports/stock-movements", { params: { startDate, endDate } }),
};

export const procurementApi = {
  listSuppliers: () => api.get<Supplier[]>("/procurement/suppliers"),
  createSupplier: (dto: CreateSupplierDto) => api.post<Supplier>("/procurement/suppliers", dto),
  listSupplierCategories: () => api.get<SupplierCategory[]>("/procurement/supplier-categories"),
  createSupplierCategory: (dto: CreateSupplierCategoryDto) => api.post<SupplierCategory>("/procurement/supplier-categories", dto),
  listPurchaseOrders: (status?: string) => api.get<PurchaseOrder[]>("/procurement/purchase-orders", { params: { status } }),
  createPurchaseOrder: (dto: CreatePurchaseOrderDto) => api.post<PurchaseOrder>("/procurement/purchase-orders", dto),
  receivePO: (dto: ReceivePoDto) => api.post("/procurement/purchase-orders/receive", dto),
};

export const hrApi = {
  listEmployees: () => api.get<Employee[]>("/hr/employees"),
  createEmployee: (dto: CreateEmployeeDto) => api.post<Employee>("/hr/employees", dto),
  listDepartments: () => api.get<Department[]>("/hr/departments"),
  createDepartment: (dto: CreateDepartmentDto) => api.post<Department>("/hr/departments", dto),
  listLeaveRequests: () => api.get<LeaveRequest[]>("/hr/leave-requests"),
  createLeaveRequest: (dto: CreateLeaveRequestDto) => api.post<LeaveRequest>("/hr/leave-requests", dto),
  reviewLeaveRequest: (dto: ReviewLeaveRequestDto) => api.post("/hr/leave-requests/review", dto),
  getDashboard: () => api.get<HrDashboardDto>("/hr/dashboard"),
};

export const dashboardApi = {
  getSummary: () => api.get<DashboardSummary>("/dashboard/summary"),
};

export const notificationApi = {
  list: (limit = 50, unreadOnly = false) =>
    api.get<NotificationItem[]>("/notifications", { params: { limit, unreadOnly } }),
  unreadCount: () => api.get<{ count: number }>("/notifications/unread-count"),
  markRead: (id: string) => api.post(`/notifications/${id}/read`),
  markAllRead: () => api.post("/notifications/read-all"),
};

export const reportApi = {
  trialBalance: (asOfDate?: string) =>
    api.get<TrialBalanceDto>("/reports/trial-balance", { params: { asOfDate } }),
  balanceSheet: (asOfDate?: string) =>
    api.get<BalanceSheetDto>("/reports/balance-sheet", { params: { asOfDate } }),
  incomeStatement: (startDate?: string, endDate?: string) =>
    api.get<IncomeStatementDto>("/reports/income-statement", { params: { startDate, endDate } }),
  stockMovements: (startDate?: string, endDate?: string) =>
    api.get<StockMovement[]>("/reports/stock-movements", { params: { startDate, endDate } }),
};

export const auditApi = {
  recent: (limit = 100) =>
    api.get<AuditLogItem[]>("/audit/recent", { params: { limit } }),
  byEntity: (entityType: string, entityId: string) =>
    api.get<AuditLogItem[]>(`/audit/entity/${entityType}/${entityId}`),
  byUser: (userId: string, limit = 100) =>
    api.get<AuditLogItem[]>(`/audit/user/${userId}`, { params: { limit } }),
};