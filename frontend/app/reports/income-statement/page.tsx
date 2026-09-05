"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { reportApi, IncomeStatementDto } from "@/lib/api";

export default function IncomeStatementPage() {
  const [data, setData] = useState<IncomeStatementDto | null>(null);
  const now = new Date();
  const [startDate, setStartDate] = useState<string>(
    new Date(now.getFullYear(), 0, 1).toISOString().split("T")[0]
  );
  const [endDate, setEndDate] = useState<string>(now.toISOString().split("T")[0]);
  const [loading, setLoading] = useState(true);
  const { error, success } = useToast();

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await reportApi.incomeStatement(startDate, endDate);
      setData(res.data);
    } catch {
      error("Failed to compile Income Statement");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [startDate, endDate]);

  const totalRevenue = data?.totalRevenue || 0;
  const totalExpenses = data?.totalExpenses || 0;
  const netIncome = data?.netIncome || 0;
  const netMargin = totalRevenue > 0 ? ((netIncome / totalRevenue) * 100).toFixed(1) : "0";

  const exportCSV = () => {
    if (!data) return;
    const lines = [
      ["Income Statement (Profit & Loss)", `From ${startDate} to ${endDate}`],
      [],
      ["REVENUES", "Account Code", "Account Name", "Amount ($)"],
      ...data.revenue.map((r) => ["", `"${r.accountCode}"`, `"${r.accountName}"`, r.amount.toFixed(2)]),
      ["TOTAL REVENUE", "", "", totalRevenue.toFixed(2)],
      [],
      ["OPERATING EXPENSES", "Account Code", "Account Name", "Amount ($)"],
      ...data.expenses.map((e) => ["", `"${e.accountCode}"`, `"${e.accountName}"`, e.amount.toFixed(2)]),
      ["TOTAL EXPENSES", "", "", totalExpenses.toFixed(2)],
      [],
      ["NET OPERATING INCOME", "", "", netIncome.toFixed(2)],
    ];

    const csvContent = "data:text/csv;charset=utf-8," + lines.map((l) => l.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Income_Statement_${startDate}_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success("Income Statement exported to CSV");
  };

  if (loading) return <LoadingSpinner label="Generating Income Statement (P&L)…" />;

  return (
    <div className="statement-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Income Statement (Profit & Loss)</h1>
          <p className="page-desc">
            Revenues, cost of goods sold, and operating expenditure for the period
          </p>
        </div>
        <div className="control-group">
          <label className="date-label">
            From:
            <input
              type="date"
              className="date-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </label>
          <label className="date-label">
            To:
            <input
              type="date"
              className="date-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </label>
          <button className="btn btn-secondary" onClick={exportCSV}>
            📥 Export CSV
          </button>
        </div>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Gross Operating Revenue"
          value={`$${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          color="green"
          icon="📈"
        />
        <StatCard
          title="Operating Expenditures"
          value={`$${totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          color="red"
          icon="📉"
        />
        <StatCard
          title="Net Operating Income"
          value={`$${netIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          subtitle={`${netMargin}% Net Margin`}
          color={netIncome >= 0 ? "green" : "red"}
          icon="💰"
        />
        <StatCard
          title="Period Performance"
          value={netIncome >= 0 ? "Profitable ✓" : "Deficit ✗"}
          subtitle={`Spread: $${Math.abs(netIncome).toFixed(2)}`}
          color={netIncome >= 0 ? "green" : "red"}
          icon="🎯"
        />
      </div>

      <div className="statement-card">
        {/* Revenue Section */}
        <div className="section-block">
          <div className="section-title rev-title">
            <span>OPERATING REVENUES</span>
            <span>${totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="line-items">
            {data?.revenue.map((item) => (
              <div key={item.accountCode} className="line-item">
                <span className="code-pill">{item.accountCode}</span>
                <span className="item-name">{item.accountName}</span>
                <span className="item-val">
                  ${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Expenses Section */}
        <div className="section-block">
          <div className="section-title exp-title">
            <span>OPERATING EXPENSES</span>
            <span>${totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="line-items">
            {data?.expenses.map((item) => (
              <div key={item.accountCode} className="line-item">
                <span className="code-pill">{item.accountCode}</span>
                <span className="item-name">{item.accountName}</span>
                <span className="item-val">
                  ${item.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Line: Net Income */}
        <div className={`bottom-line ${netIncome >= 0 ? "net-profit" : "net-loss"}`}>
          <div className="bottom-left">
            <span className="bottom-title">NET INCOME / (LOSS)</span>
            <span className="bottom-margin">{netMargin}% of Gross Revenue</span>
          </div>
          <span className="bottom-amount">
            ${netIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}
          </span>
        </div>
      </div>

      <style jsx>{`
        .statement-container {
          padding: 24px 32px 48px;
          max-width: 1440px;
          margin: 0 auto;
        }

        .header-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 24px;
        }

        .page-title {
          font-size: 24px;
          font-weight: 700;
          color: #111827;
          margin: 0 0 4px;
        }

        .page-desc {
          font-size: 14px;
          color: #6b7280;
          margin: 0;
        }

        .control-group {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .date-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          font-weight: 500;
          color: #374151;
        }

        .date-input {
          padding: 6px 10px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
          color: #111827;
        }

        .btn {
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          border: 1px solid transparent;
        }

        .btn-secondary {
          background: #ffffff;
          border-color: #d1d5db;
          color: #374151;
        }

        .btn-secondary:hover {
          background: #f9fafb;
          border-color: #9ca3af;
        }

        .kpi-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .statement-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          overflow: hidden;
        }

        .section-block {
          border-bottom: 1px solid #e5e7eb;
        }

        .section-title {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 24px;
          font-weight: 700;
          font-size: 14px;
          letter-spacing: 0.05em;
        }

        .rev-title {
          background: #ecfdf5;
          color: #065f46;
        }

        .exp-title {
          background: #fef2f2;
          color: #991b1b;
        }

        .line-items {
          padding: 8px 24px;
        }

        .line-item {
          display: flex;
          align-items: center;
          padding: 10px 8px;
          border-bottom: 1px dashed #f3f4f6;
          font-size: 14px;
        }

        .line-item:last-child {
          border-bottom: none;
        }

        .code-pill {
          font-family: monospace;
          background: #f3f4f6;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 12px;
          margin-right: 12px;
          color: #4b5563;
        }

        .item-name {
          flex: 1;
          color: #1f2937;
        }

        .item-val {
          font-family: monospace;
          font-weight: 600;
          color: #111827;
        }

        .bottom-line {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 20px 24px;
        }

        .net-profit {
          background: #f0fdf4;
          border-top: 2px solid #10b981;
          color: #065f46;
        }

        .net-loss {
          background: #fef2f2;
          border-top: 2px solid #ef4444;
          color: #991b1b;
        }

        .bottom-left {
          display: flex;
          flex-direction: column;
        }

        .bottom-title {
          font-size: 16px;
          font-weight: 700;
        }

        .bottom-margin {
          font-size: 13px;
          opacity: 0.8;
        }

        .bottom-amount {
          font-size: 22px;
          font-weight: 800;
          font-family: monospace;
        }

        @media (max-width: 768px) {
          .statement-container {
            padding: 16px;
          }
          .header-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
        }
      `}</style>
    </div>
  );
}
