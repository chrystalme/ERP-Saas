"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import LoadingSpinner from "@/components/LoadingSpinner";
import { api, DashboardSummary, RecentActivityItem } from "@/lib/api";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";

type KPI = {
  accountCount: number;
  productCount: number;
  warehouseCount: number;
  supplierCount: number;
  openPoCount: number;
  employeeCount: number;
  departmentCount: number;
  pendingLeaveCount: number;
};

type MonthlyPoint = { month: string; revenue: number; expense: number };
type ExpenseItem = { account: string; type: string };
type ModuleActivity = { finance: number; inventory: number; procurement: number; hr: number };

const COLORS = {
  revenue: "#10b981",
  expense: "#ef4444",
  primary: "#2563eb",
  gray: "#94a3b8",
};

const KPI_CARDS = [
  { key: "accountCount", label: "Accounts", icon: "💰", color: "#3b82f6" },
  { key: "productCount", label: "Products", icon: "📦", color: "#10b981" },
  { key: "warehouseCount", label: "Warehouses", icon: "🏭", color: "#f59e0b" },
  { key: "supplierCount", label: "Suppliers", icon: "🤝", color: "#8b5cf6" },
  { key: "openPoCount", label: "Open POs", icon: "📋", color: "#ec4899" },
  { key: "employeeCount", label: "Employees", icon: "👥", color: "#14b8a6" },
  { key: "departmentCount", label: "Departments", icon: "🏢", color: "#6366f1" },
  { key: "pendingLeaveCount", label: "Pending Leaves", icon: "🏖️", color: "#f97316" },
] as const;

const MODULE_COLORS = {
  finance: "#3b82f6",
  inventory: "#10b981",
  procurement: "#f59e0b",
  hr: "#8b5cf6",
};

const MODULE_LABELS = {
  finance: "Finance",
  inventory: "Inventory",
  procurement: "Procurement",
  hr: "HR",
};

export default function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchSummary() {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/dashboard/summary");
      setSummary(res.data);
    } catch (e: any) {
      if (e.response?.status === 401) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return;
      }
      setError(e.response?.data?.error || "Unable to load dashboard data. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("erp_token")) {
      window.location.href = "/login";
      return;
    }
    fetchSummary();
  }, []);

  const handleActivityClick = (item: RecentActivityItem) => {
    if (!item.id) return;
    const routes: Record<string, string> = {
      JournalEntry: `/finance/journal-entries/${item.id}`,
      PurchaseOrder: `/procurement/purchase-orders/${item.id}`,
      LeaveRequest: `/hr/leave-requests/${item.id}`,
    };
    const route = routes[item.type];
    if (route) {
      window.location.href = route;
    }
  };

  if (loading) return <LoadingSpinner label="Loading dashboard…" />;
  if (error) return (
    <div className="container">
      <div className="error-card">
        <div className="error-icon">⚠️</div>
        <h3>Dashboard failed to load</h3>
        <p>{error}</p>
        <button onClick={fetchSummary}>Retry</button>
      </div>
    </div>
  );
  if (!summary) return <div className="container"><div className="loading-state">No data available.</div></div>;

  const { kpis, monthlySeries, expenseBreakdown, moduleActivity, recentActivity } = summary;

  // Prepare pie chart data from expense accounts
  const pieData = expenseBreakdown.length > 0
    ? expenseBreakdown.map((e, i) => ({
        name: e.account.split(" ")[0],
        value: Math.max(1, 100 - i * 15),
        fullName: e.account,
        color: ["#ef4444", "#f97316", "#f59e0b", "#eab308", "#84cc16"][i % 5],
      }))
    : [{ name: "No data", value: 1, fullName: "No data", color: "#94a3b8" }];

  // Bar chart data from module activity
  const barData = moduleActivity
    ? [
        { module: "Finance", count: moduleActivity.finance, color: MODULE_COLORS.finance, key: "finance" },
        { module: "Inventory", count: moduleActivity.inventory, color: MODULE_COLORS.inventory, key: "inventory" },
        { module: "Procurement", count: moduleActivity.procurement, color: MODULE_COLORS.procurement, key: "procurement" },
        { module: "HR", count: moduleActivity.hr, color: MODULE_COLORS.hr, key: "hr" },
      ]
    : [];

  const monthlyData = monthlySeries.length > 0
    ? monthlySeries.map(m => ({
        month: `${m.year}-${String(m.month).padStart(2, "0")}`,
        revenue: m.revenue,
        expense: m.expense,
      }))
    : [{ month: "No data", revenue: 0, expense: 0 }];

  return (
    <>
      <Nav />
      <div className="container">
        {/* KPI Cards Grid */}
        <div className="kpi-grid">
          {KPI_CARDS.map(({ key, label, icon, color }) => (
            <div key={key} className="kpi-card" style={{ borderLeftColor: color }}>
              <div className="kpi-icon">{icon}</div>
              <div className="kpi-value">{(kpis as any)[key]}</div>
              <div className="kpi-label">{label}</div>
            </div>
          ))}
        </div>

        {/* Charts Row 1: Revenue vs Expense Area Chart + Expense Breakdown Pie */}
        <div className="charts-row">
          <div className="chart-card">
            <h3>Revenue vs Expense ({monthlySeries.length} Months)</h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyData} margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.revenue} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={COLORS.revenue} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={COLORS.expense} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={COLORS.expense} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="month" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
                <Tooltip
                  formatter={(value: any) => [`$${Number(value).toLocaleString()}`, ""]}
                  labelFormatter={(month) => `Month: ${month}`}
                  contentStyle={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px", boxShadow: "0 4px 6px rgba(0,0,0,0.1)" }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="Revenue"
                  stroke={COLORS.revenue}
                  fillOpacity={1}
                  fill="url(#revenueGradient)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="expense"
                  name="Expense"
                  stroke={COLORS.expense}
                  fillOpacity={1}
                  fill="url(#expenseGradient)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card">
            <h3>Expense Breakdown by Account</h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  nameKey="name"
                  label={({ name, percent }: any) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                  labelLine={false}
                >
                  {pieData.map((_, i) => (
                    <Cell key={`cell-${i}`} fill={pieData[i].color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any) => [String(value), ""]}
                  contentStyle={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px", boxShadow: "0 4px 6px rgba(0,0,0,0.1)" }}
                />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Charts Row 2: Module Activity Bar + Recent Activity Table */}
        <div className="charts-row">
          <div className="chart-card">
            <h3>Module Activity</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={barData.length ? barData : [{ module: "No data", count: 0, color: "#94a3b8", key: "none" }]} layout="vertical" margin={{ top: 10, right: 30, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" horizontal={true} vertical={false} />
                <XAxis type="number" stroke="#64748b" fontSize={12} />
                <YAxis type="category" dataKey="module" stroke="#64748b" fontSize={12} width={80} />
                <Tooltip
                  formatter={(value: any) => [String(value), ""]}
                  contentStyle={{ background: "#fff", border: "1px solid #e5e7eb", borderRadius: "8px", boxShadow: "0 4px 6px rgba(0,0,0,0.1)" }}
                  labelFormatter={(module) => module}
                />
                <Bar dataKey="count" radius={[0, 4, 4, 0]} maxBarSize={40}>
                  {barData.map((d, i) => <Cell key={`bar-${i}`} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="chart-card recent-activity">
            <h3>Recent Activity</h3>
            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Date</th>
                    <th>Description</th>
                    <th>Ref / Status</th>
                    <th className="amount-col">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {recentActivity.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="empty-state">No recent activity</td>
                    </tr>
                  ) : (
                    recentActivity.map((item, i) => (
                      <tr key={i} className="clickable-row" onClick={() => handleActivityClick(item)} style={{ cursor: item.id ? "pointer" : "default" }}>
                        <td><span className="badge">{item.type}</span></td>
                        <td>{new Date(item.date).toLocaleDateString()}</td>
                        <td>{item.description}</td>
                        <td>{item.reference}</td>
                        <td className="amount-col">{item.amount != null ? `$${item.amount.toLocaleString()}` : "—"}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
      <style jsx>{`
        .container { max-width: 1400px; margin: 0 auto; padding: 0 24px 32px; }
        .kpi-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }
        .kpi-card {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-left: 4px solid;
          border-radius: 10px;
          padding: 20px 16px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }
        .kpi-icon { font-size: 28px; margin-bottom: 8px; }
        .kpi-value { font-size: 28px; font-weight: 700; color: #111827; line-height: 1; }
        .kpi-label { font-size: 13px; color: #64748b; font-weight: 500; text-transform: uppercase; letter-spacing: 0.02em; }
        .charts-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(420px, 1fr));
          gap: 20px;
          margin-bottom: 20px;
        }
        .chart-card {
          background: #fff;
          border: 1px solid #e5e7eb;
          border-radius: 10px;
          padding: 20px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
          display: flex;
          flex-direction: column;
          min-height: 360px;
        }
        .chart-card h3 { margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #1f2933; }
        .recent-activity { min-height: 340px; flex: 1; }
        .table-wrapper { overflow-x: auto; flex: 1; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #f1f5f9; }
        th { color: #64748b; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; background: #fafafa; }
        tr:hover td { background: #fafafa; }
        .clickable-row:hover td { background: #f0f9ff; }
        .badge {
          display: inline-block;
          padding: 2px 8px;
          border-radius: 999px;
          font-size: 10px;
          font-weight: 600;
          text-transform: uppercase;
          background: #e0e7ff;
          color: #3730a3;
        }
        .amount-col { font-family: monospace; font-weight: 600; color: #059669; }
        .empty-state { text-align: center; color: #94a3b8; padding: 40px 20px; font-style: italic; }
        @media (max-width: 900px) {
          .charts-row { grid-template-columns: 1fr; }
        }
        .loading-state {
          text-align: center;
          padding: 80px 20px;
          color: #64748b;
          font-size: 16px;
        }
        .error-card {
          max-width: 480px;
          margin: 80px auto;
          background: #fff;
          border: 1px solid #fecaca;
          border-radius: 12px;
          padding: 32px;
          text-align: center;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04);
        }
        .error-icon { font-size: 36px; margin-bottom: 12px; }
        .error-card h3 { margin: 0 0 8px; color: #991b1b; font-size: 18px; }
        .error-card p { margin: 0 0 20px; color: #64748b; font-size: 14px; }
        .error-card button {
          background: #2563eb;
          color: #fff;
          border: none;
          padding: 10px 20px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
        }
        .error-card button:hover { background: #1d4ed8; }
      `}</style>
    </>
  );
}