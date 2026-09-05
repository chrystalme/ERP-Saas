"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { financeApi, Account, CreateAccountDto } from "@/lib/api";

export default function AccountsPage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateAccountDto>({
    code: "",
    name: "",
    type: "Asset",
    currencyCode: "USD",
  });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadAccounts = async () => {
    setLoading(true);
    try {
      const res = await financeApi.listAccounts();
      setAccounts(res.data || []);
    } catch {
      error("Failed to load Chart of Accounts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccounts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      error("Account code and name are required");
      return;
    }
    setSubmitting(true);
    try {
      await financeApi.createAccount(form);
      success("Account created successfully!");
      setModalOpen(false);
      setForm({ code: "", name: "", type: "Asset", currencyCode: "USD" });
      loadAccounts();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create account");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<Account>[] = [
    {
      header: "Code",
      accessor: (r) => <span className="account-code">{r.code}</span>,
      sortable: true,
    },
    {
      header: "Account Title",
      accessor: (r) => <span className="account-name">{r.name}</span>,
      sortable: true,
    },
    {
      header: "Type",
      accessor: (r) => <StatusBadge status={r.type} size="sm" />,
      sortable: true,
    },
    {
      header: "Currency",
      accessor: (r) => <span className="currency-pill">{r.currencyCode}</span>,
      sortable: true,
    },
    {
      header: "Status",
      accessor: (r) => (
        <span className={r.isActive ? "status-active" : "status-inactive"}>
          {r.isActive ? "● Active" : "○ Inactive"}
        </span>
      ),
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Chart of Accounts…" />;

  return (
    <div className="accounts-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Chart of Accounts</h1>
          <p className="page-desc">
            General ledger accounts structure categorized by Assets, Liabilities, Equity, Revenue, and Expense
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Create Account
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Total Ledger Accounts"
          value={accounts.length}
          color="blue"
          icon="📚"
        />
        <StatCard
          title="Assets & Liabilities"
          value={`${accounts.filter((a) => a.type === "Asset").length} / ${accounts.filter((a) => a.type === "Liability").length}`}
          subtitle="Balance sheet accounts"
          color="green"
          icon="🏛️"
        />
        <StatCard
          title="Revenue & Expense"
          value={`${accounts.filter((a) => a.type === "Revenue").length} / ${accounts.filter((a) => a.type === "Expense").length}`}
          subtitle="Income statement accounts"
          color="purple"
          icon="📊"
        />
      </div>

      <DataTable
        columns={columns}
        data={accounts}
        searchPlaceholder="Search accounts by code, name, or type..."
        pageSize={20}
        emptyMessage="No ledger accounts found."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Chart of Accounts Code">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Account Code"
            name="code"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="e.g. 1010, 2050, 5100"
            required
          />
          <FormField
            label="Account Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Petty Cash, Office Equipment"
            required
          />
          <FormField
            label="Account Type"
            name="type"
            type="select"
            value={form.type}
            onChange={(e) => setForm({ ...form, type: e.target.value as any })}
            options={[
              { value: "Asset", label: "Asset (1000s)" },
              { value: "Liability", label: "Liability (2000s)" },
              { value: "Equity", label: "Equity (3000s)" },
              { value: "Revenue", label: "Revenue (4000s)" },
              { value: "Expense", label: "Expense (5000s)" },
            ]}
            required
          />
          <FormField
            label="Currency Code"
            name="currencyCode"
            value={form.currencyCode}
            onChange={(e) => setForm({ ...form, currencyCode: e.target.value })}
            placeholder="USD"
            required
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Save Account"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .accounts-container {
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

        .btn {
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
          border: 1px solid transparent;
        }

        .btn-primary {
          background: #2563eb;
          color: #ffffff;
        }

        .btn-primary:hover {
          background: #1d4ed8;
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
          font-weight: 600;
          color: #111827;
        }

        .currency-pill {
          font-family: monospace;
          background: #f3f4f6;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 12px;
        }

        .status-active {
          color: #059669;
          font-size: 12px;
          font-weight: 600;
        }

        .status-inactive {
          color: #9ca3af;
          font-size: 12px;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .accounts-container {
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
