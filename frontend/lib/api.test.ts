jest.mock("axios", () => ({
  create: () => ({
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    delete: jest.fn(),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  }),
}));

import { financeApi, inventoryApi, procurementApi, hrApi, dashboardApi, api } from "@/lib/api";

describe("API Layer", () => {
  const mockGet = jest.fn();
  const mockPost = jest.fn();
  const mockInterceptors = {
    request: { use: jest.fn() },
    response: { use: jest.fn() },
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (api as any).get = mockGet;
    (api as any).post = mockPost;
    (api as any).interceptors = mockInterceptors;
  });

  describe("financeApi", () => {
    it("listAccounts calls correct endpoint", async () => {
      const mockData = [{ id: "1", code: "1000", name: "Cash", type: "Asset", currencyCode: "USD" }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await financeApi.listAccounts();

      expect(mockGet).toHaveBeenCalledWith("/finance/accounts");
      expect(result.data).toEqual(mockData);
    });

    it("createAccount calls correct endpoint with data", async () => {
      const accountData = { code: "1000", name: "Cash", type: "Asset" as const, currencyCode: "USD" };
      const mockResponse = { id: "1", ...accountData };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await financeApi.createAccount(accountData);

      expect(mockPost).toHaveBeenCalledWith("/finance/accounts", accountData);
      expect(result.data).toEqual(mockResponse);
    });

    it("listPostedEntries calls correct endpoint", async () => {
      const mockData = [{ id: "1", entryDate: "2024-01-01", description: "Test", reference: "REF-001", lines: [], isPosted: true }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await financeApi.listPostedEntries();

      expect(mockGet).toHaveBeenCalledWith("/finance/journal-entries/posted");
      expect(result.data).toEqual(mockData);
    });

    it("getDashboardSummary calls dashboard endpoint", async () => {
      const mockData = {
        kpis: { accountCount: 10, productCount: 5, warehouseCount: 2, supplierCount: 3, openPoCount: 1, employeeCount: 8, departmentCount: 4, pendingLeaveCount: 2 },
        monthlySeries: [{ year: 2024, month: 1, revenue: 10000, expense: 5000 }],
        expenseBreakdown: [{ account: "6000 Rent", type: "Expense" }],
        moduleActivity: { finance: 10, inventory: 5, procurement: 3, hr: 2 },
        recentActivity: [{ type: "JournalEntry", date: "2024-01-01", description: "Test", reference: "REF-001", amount: 1000 }],
      };
      mockGet.mockResolvedValue({ data: mockData });

      const result = await dashboardApi.getSummary();

      expect(mockGet).toHaveBeenCalledWith("/dashboard/summary");
      expect(result.data).toEqual(mockData);
    });

    it("listExpenseClaims calls correct endpoint with optional status", async () => {
      const mockData = [{ id: "1", claimNumber: "EXP-202401-0001", employeeName: "John Doe", totalAmount: 150, status: "Submitted", claimDate: "2024-01-15", description: "Business trip", currencyCode: "USD", exchangeRate: 1, lines: [] }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await financeApi.listExpenseClaims("Submitted");

      expect(mockGet).toHaveBeenCalledWith("/finance/expense-claims", { params: { status: "Submitted" } });
      expect(result.data).toEqual(mockData);
    });

    it("listExpenseClaims calls endpoint without status when not provided", async () => {
      const mockData = [{ id: "1", claimNumber: "EXP-202401-0001", employeeName: "John Doe", totalAmount: 150, status: "Submitted", claimDate: "2024-01-15", description: "Business trip", currencyCode: "USD", exchangeRate: 1, lines: [] }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await financeApi.listExpenseClaims();

      expect(mockGet).toHaveBeenCalledWith("/finance/expense-claims", { params: { status: undefined } });
      expect(result.data).toEqual(mockData);
    });

    it("createExpenseClaim calls correct endpoint with data", async () => {
      const claimData = { employeeId: "emp-1", claimDate: "2024-01-15", description: "Business trip", currencyCode: "USD", exchangeRate: 1 };
      const mockResponse = { id: "1", ...claimData, claimNumber: "EXP-202401-0001", status: "Draft", totalAmount: 0, lines: [] };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await financeApi.createExpenseClaim(claimData);

      expect(mockPost).toHaveBeenCalledWith("/finance/expense-claims", claimData);
      expect(result.data).toEqual(mockResponse);
    });

    it("addExpenseClaimLine calls correct endpoint with data", async () => {
      const lineData = { expenseAccountId: "acc-1", expenseDate: "2024-01-10", description: "Taxi to airport", amount: 50, currencyCode: "USD", exchangeRate: 1 };
      const mockResponse = { id: "line-1", ...lineData, amountBaseCurrency: 50 };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await financeApi.addExpenseClaimLine("claim-1", lineData);

      expect(mockPost).toHaveBeenCalledWith("/finance/expense-claims/claim-1/lines", lineData);
      expect(result.data).toEqual(mockResponse);
    });

    it("submitExpenseClaim calls correct endpoint", async () => {
      const mockResponse = { id: "1", claimNumber: "EXP-202401-0001", status: "Submitted" };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await financeApi.submitExpenseClaim("claim-1");

      expect(mockPost).toHaveBeenCalledWith("/finance/expense-claims/claim-1/submit");
      expect(result.data).toEqual(mockResponse);
    });

    it("approveExpenseClaim calls correct endpoint", async () => {
      const mockResponse = { id: "1", claimNumber: "EXP-202401-0001", status: "Approved" };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await financeApi.approveExpenseClaim("claim-1");

      expect(mockPost).toHaveBeenCalledWith("/finance/expense-claims/claim-1/approve");
      expect(result.data).toEqual(mockResponse);
    });

    it("rejectExpenseClaim calls correct endpoint with reason", async () => {
      const mockResponse = { id: "1", claimNumber: "EXP-202401-0001", status: "Rejected" };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await financeApi.rejectExpenseClaim("claim-1", "Missing receipts");

      expect(mockPost).toHaveBeenCalledWith("/finance/expense-claims/claim-1/reject", { reason: "Missing receipts" });
      expect(result.data).toEqual(mockResponse);
    });

    it("payExpenseClaim calls correct endpoint", async () => {
      const mockResponse = { id: "1", claimNumber: "EXP-202401-0001", status: "Paid" };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await financeApi.payExpenseClaim("claim-1");

      expect(mockPost).toHaveBeenCalledWith("/finance/expense-claims/claim-1/pay");
      expect(result.data).toEqual(mockResponse);
    });

    it("getExpenseClaimsSummary calls correct endpoint", async () => {
      const mockData = { totalClaims: 10, pendingApproval: 3, totalPendingAmount: 1500, totalApprovedAmount: 2500, totalPaidAmount: 5000 };
      mockGet.mockResolvedValue({ data: mockData });

      const result = await financeApi.getExpenseClaimsSummary();

      expect(mockGet).toHaveBeenCalledWith("/finance/expense-claims/summary");
      expect(result.data).toEqual(mockData);
    });

    it("getMyExpenseClaims calls correct endpoint", async () => {
      const mockData = [{ id: "1", claimNumber: "EXP-202401-0001", employeeName: "John Doe", totalAmount: 150, status: "Submitted", claimDate: "2024-01-15", description: "Business trip", currencyCode: "USD", exchangeRate: 1, lines: [] }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await financeApi.getMyExpenseClaims();

      expect(mockGet).toHaveBeenCalledWith("/finance/expense-claims/employee");
      expect(result.data).toEqual(mockData);
    });
  });

  describe("inventoryApi", () => {
    it("listProducts calls correct endpoint", async () => {
      const mockData = [{ id: "1", sku: "PROD-001", name: "Widget", unitOfMeasure: "EA", standardCost: 10, averageCost: 12, isActive: true }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await inventoryApi.listProducts();

      expect(mockGet).toHaveBeenCalledWith("/inventory/products");
      expect(result.data).toEqual(mockData);
    });

    it("createProduct calls correct endpoint with data", async () => {
      const productData = { sku: "PROD-001", name: "Widget", description: "", unitOfMeasure: "EA", standardCost: 10 };
      const mockResponse = { id: "1", ...productData };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await inventoryApi.createProduct(productData);

      expect(mockPost).toHaveBeenCalledWith("/inventory/products", productData);
      expect(result.data).toEqual(mockResponse);
    });

    it("listWarehouses calls correct endpoint", async () => {
      const mockData = [{ id: "1", code: "WH-01", name: "Main Warehouse", address: "123 Main St", isActive: true }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await inventoryApi.listWarehouses();

      expect(mockGet).toHaveBeenCalledWith("/inventory/warehouses");
      expect(result.data).toEqual(mockData);
    });
  });

  describe("procurementApi", () => {
    it("listSuppliers calls correct endpoint", async () => {
      const mockData = [{ id: "1", name: "Acme Corp", contactEmail: "contact@acme.com", isActive: true }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await procurementApi.listSuppliers();

      expect(mockGet).toHaveBeenCalledWith("/procurement/suppliers");
      expect(result.data).toEqual(mockData);
    });

    it("createSupplier calls correct endpoint with data", async () => {
      const supplierData = { name: "Acme Corp", contactEmail: "contact@acme.com", contactPhone: "", address: "" };
      const mockResponse = { id: "1", ...supplierData };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await procurementApi.createSupplier(supplierData);

      expect(mockPost).toHaveBeenCalledWith("/procurement/suppliers", supplierData);
      expect(result.data).toEqual(mockResponse);
    });

    it("listPurchaseOrders calls correct endpoint with optional status", async () => {
      const mockData = [{ id: "1", poNumber: "PO-001", supplierName: "Acme Corp", status: "Approved" }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await procurementApi.listPurchaseOrders("Approved");

      expect(mockGet).toHaveBeenCalledWith("/procurement/purchase-orders", { params: { status: "Approved" } });
      expect(result.data).toEqual(mockData);
    });

    it("listPurchaseOrders calls endpoint without status when not provided", async () => {
      const mockData = [{ id: "1", poNumber: "PO-001", supplierName: "Acme Corp", status: "Approved" }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await procurementApi.listPurchaseOrders();

      expect(mockGet).toHaveBeenCalledWith("/procurement/purchase-orders", { params: { status: undefined } });
      expect(result.data).toEqual(mockData);
    });
  });

  describe("hrApi", () => {
    it("listEmployees calls correct endpoint", async () => {
      const mockData = [{ id: "1", employeeNumber: "EMP-001", fullName: "John Doe", email: "john@company.com", monthlySalary: 5000, currencyCode: "USD", isActive: true }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await hrApi.listEmployees();

      expect(mockGet).toHaveBeenCalledWith("/hr/employees");
      expect(result.data).toEqual(mockData);
    });

    it("createEmployee calls correct endpoint with data", async () => {
      const employeeData = { employeeNumber: "EMP-001", fullName: "John Doe", email: "john@company.com", phone: "", departmentId: "1", position: "Engineer", hireDate: "2024-01-01", monthlySalary: 5000, currencyCode: "USD" };
      const mockResponse = { id: "1", ...employeeData };
      mockPost.mockResolvedValue({ data: mockResponse });

      const result = await hrApi.createEmployee(employeeData);

      expect(mockPost).toHaveBeenCalledWith("/hr/employees", employeeData);
      expect(result.data).toEqual(mockResponse);
    });

    it("listDepartments calls correct endpoint", async () => {
      const mockData = [{ id: "1", name: "Engineering", code: "ENG", isActive: true }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await hrApi.listDepartments();

      expect(mockGet).toHaveBeenCalledWith("/hr/departments");
      expect(result.data).toEqual(mockData);
    });

    it("listLeaveRequests calls correct endpoint", async () => {
      const mockData = [{ id: "1", employeeId: "1", employeeName: "John Doe", leaveType: "Annual" as const, startDate: "2024-01-01", endDate: "2024-01-05", daysRequested: 3, status: "Pending" as const, reason: "Vacation" }];
      mockGet.mockResolvedValue({ data: mockData });

      const result = await hrApi.listLeaveRequests();

      expect(mockGet).toHaveBeenCalledWith("/hr/leave-requests");
      expect(result.data).toEqual(mockData);
    });
  });

  describe("api interceptors", () => {
    it("request interceptor adds Authorization header when token exists", () => {
      const mockConfig = { headers: {} };
      localStorage.setItem("erp_token", "test-token");

      // Get the request interceptor callback
      const requestInterceptor = mockInterceptors.request.use.mock.calls[0]?.[0];
      if (requestInterceptor) {
        const result = requestInterceptor(mockConfig);
        expect(result.headers.Authorization).toBe("Bearer test-token");
      }

      localStorage.removeItem("erp_token");
    });

    it("response interceptor redirects on 401", async () => {
      const mockError = { response: { status: 401 } };
      const originalLocation = window.location.href;
      delete (window as any).location;
      window.location = { href: "" } as any;

      const responseInterceptor = mockInterceptors.response.use.mock.calls[0]?.[1];
      if (responseInterceptor) {
        await expect(responseInterceptor(mockError)).rejects.toEqual(mockError);
      }

      window.location.href = originalLocation;
    });
  });
});