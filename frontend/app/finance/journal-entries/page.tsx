"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { financeApi, JournalEntry, Account } from "@/lib/api";

export default function JournalEntriesPage() {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);

  // New Journal Entry Form
  const [entryDate, setEntryDate] = useState(new Date().toISOString().split("T")[0]);
  const [reference, setReference] = useState("");
  const [description, setDescription] = useState("");
  const [lines, setLines] = useState<
    { accountId: string; side: "Debit" | "Credit"; amount: number; description: string }[]
  >([
    { accountId: "", side: "Debit", amount: 0, description: "" },
    { accountId: "", side: "Credit", amount: 0, description: "" },
  ]);
  const [submitting, setSubmitting] = useState(false);

  const { success, error } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [entriesRes, accountsRes] = await Promise.all([
        financeApi.listPostedEntries(),
        financeApi.listAccounts(),
      ]);
      setEntries(entriesRes.data || []);
      setAccounts(accountsRes.data || []);
    } catch {
      error("Failed to load journal entries");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const addLine = () => {
    setLines([...lines, { accountId: "", side: "Debit", amount: 0, description: "" }]);
  };

  const removeLine = (idx: number) => {
    if (lines.length <= 2) return;
    setLines(lines.filter((_, i) => i !== idx));
  };

  const updateLine = (idx: number, field: string, val: any) => {
    const next = [...lines];
    next[idx] = { ...next[idx], [field]: val };
    setLines(next);
  };

  const totalDebit = lines.filter((l) => l.side === "Debit").reduce((sum, l) => sum + Number(l.amount || 0), 0);
  const totalCredit = lines.filter((l) => l.side === "Credit").reduce((sum, l) => sum + Number(l.amount || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reference.trim() || !description.trim()) {
      error("Reference and Description are required");
      return;
    }
    if (!isBalanced) {
      error(`Debits ($${totalDebit.toFixed(2)}) must equal Credits ($${totalCredit.toFixed(2)})`);
      return;
    }
    if (lines.some((l) => !l.accountId || l.amount <= 0)) {
      error("Each line must specify an account and an amount greater than 0");
      return;
    }

    setSubmitting(true);
    try {
      await financeApi.createJournalEntry({
        entryDate,
        reference,
        description,
        lines: lines.map((l) => ({
          accountId: l.accountId,
          description: l.description || description,
          amount: Number(l.amount),
          currencyCode: "USD",
          exchangeRate: 1,
        })),
      });
      success("Journal entry recorded successfully!");
      setModalOpen(false);
      setReference("");
      setDescription("");
      setLines([
        { accountId: "", side: "Debit", amount: 0, description: "" },
        { accountId: "", side: "Credit", amount: 0, description: "" },
      ]);
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to post journal entry");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<JournalEntry>[] = [
    {
      header: "Entry Date",
      accessor: (r) => (
        <span className="entry-date">
          {new Date(r.entryDate).toLocaleDateString(undefined, {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
      ),
      sortable: true,
    },
    {
      header: "Reference",
      accessor: (r) => <span className="ref-pill">{r.reference}</span>,
      sortable: true,
    },
    {
      header: "Description",
      accessor: (r) => <span className="desc-text">{r.description}</span>,
      sortable: true,
    },
    {
      header: "Line Count",
      accessor: (r) => `${r.lines?.length || 0} lines`,
      sortable: true,
    },
    {
      header: "Status",
      accessor: () => <StatusBadge status="Posted" size="sm" />,
    },
    {
      header: "Action",
      accessor: (r) => (
        <button className="view-btn" onClick={() => setSelectedEntry(r)}>
          View Lines
        </button>
      ),
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Journal Entries Ledger…" />;

  return (
    <div className="journal-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">General Journal Entries</h1>
          <p className="page-desc">
            Audited financial transactions enforced by strict double-entry accounting invariants
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Post Journal Entry
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Posted Journal Entries"
          value={entries.length}
          subtitle="Immutable general ledger"
          color="blue"
          icon="📖"
        />
        <StatCard
          title="Accounting Standard"
          value="US GAAP / IFRS"
          subtitle="Strict double entry enforced"
          color="green"
          icon="⚖️"
        />
      </div>

      <DataTable
        columns={columns}
        data={entries}
        searchPlaceholder="Search journal entries by reference or description..."
        pageSize={15}
        emptyMessage="No posted journal entries found."
      />

      {/* View Lines Modal */}
      <Modal
        isOpen={!!selectedEntry}
        onClose={() => setSelectedEntry(null)}
        title={`Journal Entry: ${selectedEntry?.reference}`}
        size="lg"
      >
        {selectedEntry && (
          <div>
            <div className="entry-meta">
              <div>
                <strong>Date:</strong> {new Date(selectedEntry.entryDate).toLocaleDateString()}
              </div>
              <div>
                <strong>Description:</strong> {selectedEntry.description}
              </div>
              <div>
                <strong>Status:</strong> <StatusBadge status="Posted" size="sm" />
              </div>
            </div>

            <table className="lines-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Description</th>
                  <th>Debit ($)</th>
                  <th>Credit ($)</th>
                </tr>
              </thead>
              <tbody>
                {selectedEntry.lines?.map((line, idx) => {
                  const acct = accounts.find((a) => a.id === line.accountId);
                  const isDebit = line.amountBaseCurrency >= 0 || (line as any).side === 0;
                  return (
                    <tr key={idx}>
                      <td>
                        <strong>{acct ? `${acct.code} — ${acct.name}` : line.accountId}</strong>
                      </td>
                      <td>{line.description || selectedEntry.description}</td>
                      <td className="debit-cell">{isDebit ? `$${Math.abs(line.amount).toFixed(2)}` : "—"}</td>
                      <td className="credit-cell">{!isDebit ? `$${Math.abs(line.amount).toFixed(2)}` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>

      {/* Create Journal Entry Modal */}
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Record New Journal Entry" size="lg">
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <FormField
              label="Entry Date"
              name="entryDate"
              type="date"
              value={entryDate}
              onChange={(e) => setEntryDate(e.target.value)}
              required
            />
            <FormField
              label="Reference Number"
              name="reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="e.g. JE-202609-001"
              required
            />
          </div>

          <FormField
            label="Transaction Description"
            name="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="e.g. Monthly equipment depreciation, payroll adjustment"
            required
          />

          <div className="lines-editor-header">
            <h4>Journal Lines</h4>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addLine}>
              + Add Line
            </button>
          </div>

          <div className="lines-editor">
            {lines.map((l, i) => (
              <div key={i} className="line-edit-row">
                <select
                  value={l.accountId}
                  onChange={(e) => updateLine(i, "accountId", e.target.value)}
                  className="line-select"
                  required
                >
                  <option value="">Select Account...</option>
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.code} — {a.name} ({a.type})
                    </option>
                  ))}
                </select>

                <select
                  value={l.side}
                  onChange={(e) => updateLine(i, "side", e.target.value)}
                  className="line-side"
                >
                  <option value="Debit">Debit (+)</option>
                  <option value="Credit">Credit (-)</option>
                </select>

                <input
                  type="number"
                  step="0.01"
                  placeholder="Amount"
                  value={l.amount || ""}
                  onChange={(e) => updateLine(i, "amount", e.target.value)}
                  className="line-amount"
                  required
                />

                <input
                  type="text"
                  placeholder="Line memo..."
                  value={l.description}
                  onChange={(e) => updateLine(i, "description", e.target.value)}
                  className="line-memo"
                />

                {lines.length > 2 && (
                  <button type="button" className="del-btn" onClick={() => removeLine(i)}>
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="balance-checker">
            <div>
              <span>Debits: <strong>${totalDebit.toFixed(2)}</strong></span>
              <span style={{ marginLeft: 20 }}>Credits: <strong>${totalCredit.toFixed(2)}</strong></span>
            </div>
            <span className={isBalanced ? "status-balanced" : "status-unbalanced"}>
              {isBalanced ? "✓ Balanced" : `✗ Difference: $${Math.abs(totalDebit - totalCredit).toFixed(2)}`}
            </span>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting || !isBalanced}>
              {submitting ? "Posting…" : "Post to Ledger"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .journal-container {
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

        .btn-sm {
          padding: 4px 10px;
          font-size: 12px;
        }

        .kpi-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .entry-date {
          color: #4b5563;
          font-size: 13px;
        }

        .ref-pill {
          font-family: monospace;
          background: #f3f4f6;
          color: #2563eb;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 600;
        }

        .desc-text {
          font-weight: 500;
          color: #111827;
        }

        .view-btn {
          background: #eff6ff;
          color: #2563eb;
          border: 1px solid #bfdbfe;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 12px;
          cursor: pointer;
        }

        .view-btn:hover {
          background: #dbeafe;
        }

        .entry-meta {
          display: flex;
          gap: 24px;
          padding: 12px 16px;
          background: #f9fafb;
          border-radius: 8px;
          margin-bottom: 16px;
          font-size: 13px;
        }

        .lines-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
        }

        .lines-table th {
          text-align: left;
          padding: 8px;
          border-bottom: 2px solid #e5e7eb;
          color: #6b7280;
        }

        .lines-table td {
          padding: 8px;
          border-bottom: 1px solid #f3f4f6;
        }

        .debit-cell {
          color: #059669;
          font-family: monospace;
        }

        .credit-cell {
          color: #dc2626;
          font-family: monospace;
        }

        .form-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
        }

        .lines-editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin: 16px 0 8px;
        }

        .lines-editor-header h4 {
          margin: 0;
          font-size: 14px;
        }

        .lines-editor {
          display: flex;
          flex-direction: column;
          gap: 10px;
          max-height: 240px;
          overflow-y: auto;
          margin-bottom: 16px;
        }

        .line-edit-row {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .line-select {
          flex: 2;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .line-side {
          width: 100px;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .line-amount {
          width: 110px;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .line-memo {
          flex: 2;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .del-btn {
          background: none;
          border: none;
          color: #ef4444;
          cursor: pointer;
          font-size: 14px;
          padding: 4px;
        }

        .balance-checker {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          background: #f8fafc;
          border-radius: 8px;
          border: 1px solid #e2e8f0;
          font-size: 13px;
        }

        .status-balanced {
          color: #059669;
          font-weight: 700;
        }

        .status-unbalanced {
          color: #dc2626;
          font-weight: 700;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 20px;
        }

        @media (max-width: 768px) {
          .journal-container {
            padding: 16px;
          }
          .header-row {
            flex-direction: column;
            align-items: flex-start;
            gap: 16px;
          }
          .form-row {
            grid-template-columns: 1fr;
          }
          .line-edit-row {
            flex-wrap: wrap;
          }
        }
      `}</style>
    </div>
  );
}
