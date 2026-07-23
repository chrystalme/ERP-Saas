import { render, screen } from "@testing-library/react";
import { waitFor } from "@testing-library/dom";
import DashboardPage from "@/app/dashboard/page";
import { api, DashboardSummary } from "@/lib/api";

// Mock the API
jest.mock("@/lib/api", () => ({
  api: {
    get: jest.fn(),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  },
  DashboardSummary: {},
}));

// Mock Next.js router
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn() }),
}));

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
};
Object.defineProperty(window, "localStorage", { value: mockLocalStorage });

// Mock window.location
delete (window as any).location;
window.location = { href: "" } as any;

// Mock LoadingSpinner
jest.mock("@/components/LoadingSpinner", () => ({
  __esModule: true,
  default: ({ label }: { label: string }) => <div data-testid="loading">{label}</div>,
}));

// Mock Nav
jest.mock("@/components/Nav", () => ({
  Nav: () => <nav data-testid="nav">Nav</nav>,
}));

describe("DashboardPage", () => {
  const mockSummary: DashboardSummary = {
    kpis: {
      accountCount: 10,
      productCount: 5,
      warehouseCount: 2,
      supplierCount: 3,
      openPoCount: 1,
      employeeCount: 8,
      departmentCount: 4,
      pendingLeaveCount: 2,
    },
    monthlySeries: [
      { year: 2024, month: 1, revenue: 10000, expense: 5000 },
      { year: 2024, month: 2, revenue: 12000, expense: 6000 },
    ],
    expenseBreakdown: [
      { account: "6000 Rent", type: "Expense" },
      { account: "6100 Utilities", type: "Expense" },
    ],
    moduleActivity: {
      finance: 15,
      inventory: 7,
      procurement: 4,
      hr: 3,
    },
    recentActivity: [
      { type: "JournalEntry", date: "2024-01-15", description: "Monthly rent", reference: "JE-001", amount: 5000, id: "1" },
      { type: "PurchaseOrder", date: "2024-01-14", description: "PO-001", reference: "Approved", amount: 10000, id: "2" },
      { type: "LeaveRequest", date: "2024-01-13", description: "John Doe - Vacation", reference: "Pending", amount: null, id: "3" },
    ],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue("fake-token");
    (api.get as jest.Mock).mockResolvedValue({ data: mockSummary });
  });

  it("renders loading state initially", () => {
    render(<DashboardPage />);
    expect(screen.getByTestId("loading")).toBeInTheDocument();
  });

  it("renders KPI cards after data loads", async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Accounts")).toBeInTheDocument();
      expect(screen.getByText("10")).toBeInTheDocument();
      expect(screen.getByText("Products")).toBeInTheDocument();
      expect(screen.getByText("5")).toBeInTheDocument();
      expect(screen.getByText("Warehouses")).toBeInTheDocument();
      expect(screen.getByText("2")).toBeInTheDocument();
    });
  });

  it("renders revenue vs expense chart title", async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Revenue vs Expense (2 Months)")).toBeInTheDocument();
    });
  });

  it("renders expense breakdown chart title", async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Expense Breakdown by Account")).toBeInTheDocument();
    });
  });

  it("renders module activity chart title", async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Module Activity")).toBeInTheDocument();
    });
  });

  it("renders recent activity table with data", async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Recent Activity")).toBeInTheDocument();
      expect(screen.getByText("JournalEntry")).toBeInTheDocument();
      expect(screen.getByText("Monthly rent")).toBeInTheDocument();
      expect(screen.getByText("JE-001")).toBeInTheDocument();
      expect(screen.getByText("$5,000")).toBeInTheDocument();
      expect(screen.getByText("PurchaseOrder")).toBeInTheDocument();
      expect(screen.getByText("PO-001")).toBeInTheDocument();
      expect(screen.getByText("LeaveRequest")).toBeInTheDocument();
    });
  });

  it("handles API error gracefully", async () => {
    (api.get as jest.Mock).mockRejectedValueOnce({
      response: { status: 500, data: { error: "Server error" } },
    });

    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("Dashboard failed to load")).toBeInTheDocument();
      expect(screen.getByText("Server error")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Retry" })).toBeInTheDocument();
    });
  });

  it("redirects to login when token is missing", () => {
    mockLocalStorage.getItem.mockReturnValue(null);

    render(<DashboardPage />);

    expect(window.location.href).toBe("/login");
  });

  it("formats amounts correctly in recent activity", async () => {
    render(<DashboardPage />);

    await waitFor(() => {
      expect(screen.getByText("$5,000")).toBeInTheDocument();
      expect(screen.getByText("$10,000")).toBeInTheDocument();
      // Amount is null for leave request
      expect(screen.getByText("—")).toBeInTheDocument();
    });
  });
});