"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { reportApi, BalanceSheetDto } from "@/lib/api";

export default function BalanceSheetPage() {
  const [data, setData] = useState<BalanceSheetDto | null>(null);
  const [asOfDate, setAsOfDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState(true);
  const { error, success } = useToast();

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await reportApi.balanceSheet(asOfDate);
      setData(res.data);
    } catch {
      error("Failed to load Balance Sheet");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [asOfDate]);

  const totalAssets = data?.totalAssets || 0;
  const totalLiabilities = data?.totalLiabilities || 0;
  const totalEquity = data?.totalEquity || 0;
  const equationBalance = Math.abs(totalAssets - (totalLiabilities + totalEquity));
  const isBalanced = equationBalance < 0.01;

  const exportCSV = () => {
    if (!data) return;
    const lines = [
      ["Balance Sheet", `As of ${asOfDate}`],
      [],
      ["ASSETS", "Account Code", "Account Name", "Amount ($)"],
      ...data.assets.map((a) => ["", `"${a.accountCode}"`, `"${a.accountName}"`, a.balance.toFixed(2)]),
      ["TOTAL ASSETS", "", "", totalAssets.toFixed(2)],
      [],
      ["LIABILITIES", "Account Code", "Account Name", "Amount ($)"],
      ...data.liabilities.map((l) => ["", `"${l.accountCode}"`, `"${l.accountName}"`, l.balance.toFixed(2)]),
      ["TOTAL LIABILITIES", "", "", totalLiabilities.toFixed(2)],
      [],
      ["EQUITY", "Account Code", "Account Name", "Amount ($)"],
      ...data.equity.map((e) => ["", `"${e.accountCode}"`, `"${e.accountName}"`, e.balance.toFixed(2)]),
      ["TOTAL EQUITY", "", "", totalEquity.toFixed(2)],
      [],
      ["TOTAL LIABILITIES & EQUITY", "", "", (totalLiabilities + totalEquity).toFixed(2)],
    ];

    const csvContent = "data:text/csv;charset=utf-8," + lines.map((l) => l.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Balance_Sheet_${asOfDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success("Balance Sheet exported to CSV");
  };

  if (loading) return <LoadingSpinner label="Generating Balance Sheet Statement…" />;

  return (
    <div className="sheet-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Balance Sheet Statement</h1>
          <p className="page-desc">
            Statement of Financial Position: Assets, Liabilities, and Equity
          </p>
        </div>
        <div className="control-group">
          <label className="date-label">
            As of:
            <input
              type="date"
              className="date-input"
              value={asOfDate}
              onChange={(e) => setAsOfDate(e.target.value)}
            />
          </label>
          <button className="btn btn-secondary" onClick={exportCSV}>
            📥 Export CSV
          </button>
        </div>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Total Assets"
          value={`$${totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          color="green"
          icon="🏢"
        />
        <StatCard
          title="Total Liabilities"
          value={`$${totalLiabilities.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          color="yellow"
          icon="📝"
        />
        <StatCard
          title="Total Equity"
          value={`$${totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          color="blue"
          icon="💼"
        />
        <StatCard
          title="Accounting Invariant"
          value={isBalanced ? "Balanced (A = L + E)" : "Difference Detected"}
          subtitle={`Assets vs. Claims: $${equationBalance.toFixed(2)}`}
          color={isBalanced ? "green" : "red"}
          icon="⚖️"
        />
      </div>

      <div className="sections-grid">
        {/* Assets Section */}
        <div className="section-card">
          <div className="section-header assets-header">
            <h3>ASSETS</h3>
            <span>${totalAssets.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="item-table">
            {data?.assets.map((item) => (
              <div key={item.accountCode} className="sheet-row">
                <span className="code-pill">{item.accountCode}</span>
                <span className="item-title">{item.accountName}</span>
                <span className="item-amount">
                  ${item.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Liabilities & Equity Section */}
        <div className="section-card">
          <div className="section-header liab-header">
            <h3>LIABILITIES</h3>
            <span>${totalLiabilities.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="item-table">
            {data?.liabilities.map((item) => (
              <div key={item.accountCode} className="sheet-row">
                <span className="code-pill">{item.accountCode}</span>
                <span className="item-title">{item.accountName}</span>
                <span className="item-amount">
                  ${item.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
            {data?.liabilities.length === 0 && (
              <div className="empty-text">No liabilities on record</div>
            )}
          </div>

          <div className="section-header equity-header">
            <h3>EQUITY</h3>
            <span>${totalEquity.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
          </div>
          <div className="item-table">
            {data?.equity.map((item) => (
              <div key={item.accountCode} className="sheet-row">
                <span className="code-pill">{item.accountCode}</span>
                <span className="item-title">{item.accountName}</span>
                <span className="item-amount">
                  ${item.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>

          <div className="claims-footer">
            <span>Total Liabilities & Equity:</span>
            <span>
              ${(totalLiabilities + totalEquity).toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      <style jsx>{`
        .sheet-container {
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

        .sections-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 24px;
        }

        .section-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          overflow: hidden;
        }

        .section-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 14px 20px;
          font-weight: 700;
          font-size: 15px;
        }

        .section-header h3 {
          margin: 0;
          font-size: 15px;
          letter-spacing: 0.05em;
        }

        .assets-header {
          background: #ecfdf5;
          color: #065f46;
          border-bottom: 1px solid #a7f3d0;
        }

        .liab-header {
          background: #fffbeb;
          color: #92400e;
          border-bottom: 1px solid #fde68a;
        }

        .equity-header {
          background: #eff6ff;
          color: #1e40af;
          border-top: 1px solid #e5e7eb;
          border-bottom: 1px solid #bfdbfe;
        }

        .item-table {
          padding: 8px 16px;
        }

        .sheet-row {
          display: flex;
          align-items: center;
          padding: 10px 8px;
          border-bottom: 1px dashed #f3f4f6;
          font-size: 14px;
        }

        .sheet-row:last-child {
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

        .item-title {
          flex: 1;
          color: #1f2937;
        }

        .item-amount {
          font-family: monospace;
          font-weight: 600;
          color: #111827;
        }

        .claims-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          background: #f8fafc;
          border-top: 2px solid #e2e8f0;
          font-weight: 700;
          font-size: 15px;
          color: #111827;
        }

        .empty-text {
          padding: 16px;
          text-align: center;
          color: #9ca3af;
          font-size: 13px;
        }

        @media (max-width: 900px) {
          .sections-grid {
            grid-template-columns: 1fr;
          }
          .sheet-container {
            padding: 16px;
          }
        }
      `}</style>
    </div>
  );
}
