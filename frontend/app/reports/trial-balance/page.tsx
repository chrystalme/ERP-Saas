"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { reportApi, TrialBalanceRow, TrialBalanceDto } from "@/lib/api";

export default function TrialBalancePage() {
  const [data, setData] = useState<TrialBalanceDto | null>(null);
  const [asOfDate, setAsOfDate] = useState<string>(
    new Date().toISOString().split("T")[0]
  );
  const [loading, setLoading] = useState(true);
  const { error, success } = useToast();

  const loadReport = async () => {
    setLoading(true);
    try {
      const res = await reportApi.trialBalance(asOfDate);
      setData(res.data);
    } catch {
      error("Failed to generate Trial Balance report");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, [asOfDate]);

  const exportCSV = () => {
    if (!data?.rows || data.rows.length === 0) return;
    const headers = ["Account Code", "Account Name", "Account Type", "Debit Total", "Credit Total", "Net Balance"];
    const rows = data.rows.map((r) => [
      `"${r.accountCode}"`,
      `"${r.accountName}"`,
      `"${r.accountType}"`,
      r.debitTotal.toFixed(2),
      r.creditTotal.toFixed(2),
      r.balance.toFixed(2),
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Trial_Balance_${asOfDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    success("Trial Balance exported to CSV");
  };

  const columns: Column<TrialBalanceRow>[] = [
    {
      header: "Code",
      accessor: (r) => <span className="account-code">{r.accountCode}</span>,
      sortable: true,
    },
    {
      header: "Account Title",
      accessor: (r) => <span className="account-name">{r.accountName}</span>,
      sortable: true,
    },
    {
      header: "Classification",
      accessor: (r) => <StatusBadge status={r.accountType} size="sm" />,
      sortable: true,
    },
    {
      header: "Debit ($)",
      accessor: (r) => (
        <span className="amount debit">
          {r.debitTotal > 0 ? `$${r.debitTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "—"}
        </span>
      ),
      sortable: true,
    },
    {
      header: "Credit ($)",
      accessor: (r) => (
        <span className="amount credit">
          {r.creditTotal > 0 ? `$${r.creditTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : "—"}
        </span>
      ),
      sortable: true,
    },
    {
      header: "Ending Balance ($)",
      accessor: (r) => (
        <span className={`amount ${r.balance >= 0 ? "balance-pos" : "balance-neg"}`}>
          ${r.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      ),
      sortable: true,
    },
  ];

  const totalDebits = data?.totalDebits || 0;
  const totalCredits = data?.totalCredits || 0;
  const isBalanced = Math.abs(totalDebits - totalCredits) < 0.01;

  return (
    <div className="report-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Trial Balance Report</h1>
          <p className="page-desc">
            Double-entry ledger balances across all active chart of accounts
          </p>
        </div>
        <div className="control-group">
          <label className="date-label">
            As of Date:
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
          title="Total Ledger Debits"
          value={`$${totalDebits.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          color="blue"
          icon="Debit"
        />
        <StatCard
          title="Total Ledger Credits"
          value={`$${totalCredits.toLocaleString(undefined, { minimumFractionDigits: 2 })}`}
          color="blue"
          icon="Credit"
        />
        <StatCard
          title="Ledger Equation"
          value={isBalanced ? "In Balance ✓" : "Out of Balance ✗"}
          subtitle={`Difference: $${Math.abs(totalDebits - totalCredits).toFixed(2)}`}
          color={isBalanced ? "green" : "red"}
          icon="⚖️"
        />
        <StatCard
          title="Accounts Tracked"
          value={data?.rows?.length || 0}
          color="purple"
          icon="📚"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Compiling Trial Balance…" />
      ) : (
        <div className="table-card">
          <DataTable
            columns={columns}
            data={data?.rows || []}
            searchPlaceholder="Filter accounts by code, title or type..."
            pageSize={25}
            emptyMessage="No account balances found for the selected period."
          />

          <div className="totals-footer">
            <div className="footer-label">Grand Total:</div>
            <div className="footer-totals">
              <span className="total-debit">
                Debits: ${totalDebits.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
              <span className="total-credit">
                Credits: ${totalCredits.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        .report-container {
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

        .account-code {
          font-family: monospace;
          font-weight: 700;
          color: #2563eb;
        }

        .account-name {
          font-weight: 500;
          color: #111827;
        }

        .amount {
          font-family: monospace;
          font-size: 13px;
        }

        .debit {
          color: #059669;
        }

        .credit {
          color: #dc2626;
        }

        .balance-pos {
          color: #111827;
          font-weight: 600;
        }

        .balance-neg {
          color: #dc2626;
          font-weight: 600;
        }

        .table-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          overflow: hidden;
        }

        .totals-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 16px 24px;
          background: #f8fafc;
          border-top: 2px solid #e2e8f0;
          font-weight: 700;
          font-size: 15px;
        }

        .footer-totals {
          display: flex;
          gap: 24px;
        }

        .total-debit {
          color: #059669;
        }

        .total-credit {
          color: #dc2626;
        }

        @media (max-width: 768px) {
          .report-container {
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
