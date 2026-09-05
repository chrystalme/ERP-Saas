"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import {
  financeApi,
  api,
  ExpenseClaim,
  Account,
  ExpenseClaimSummaryDto,
} from "@/lib/api";

export default function ExpenseClaimsPage() {
  const [claims, setClaims] = useState<ExpenseClaim[]>([]);
  const [summary, setSummary] = useState<ExpenseClaimSummaryDto | null>(null);
  const [employees, setEmployees] = useState<{ id: string; fullName: string }[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Create Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [claimForm, setClaimForm] = useState({
    employeeId: "",
    claimDate: new Date().toISOString().split("T")[0],
    description: "",
  });

  // Details Modal
  const [selectedClaim, setSelectedClaim] = useState<ExpenseClaim | null>(null);

  // Add Line State
  const [lineForm, setLineForm] = useState({
    expenseAccountId: "",
    expenseDate: new Date().toISOString().split("T")[0],
    description: "",
    amount: 0,
  });

  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [claimsRes, sumRes, empRes, acctRes] = await Promise.all([
        financeApi.listExpenseClaims(filter === "all" ? undefined : filter),
        financeApi.getExpenseClaimsSummary(),
        api.get("/hr/employees"),
        financeApi.listAccounts(),
      ]);
      setClaims(claimsRes.data || []);
      setSummary(sumRes.data);
      setEmployees(empRes.data || []);
      setAccounts((acctRes.data || []).filter((a: Account) => a.type === "Expense"));
    } catch {
      error("Failed to load expense claims");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [filter]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimForm.employeeId || !claimForm.description) {
      error("Employee and description are required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await financeApi.createExpenseClaim({
        employeeId: claimForm.employeeId,
        claimDate: claimForm.claimDate,
        description: claimForm.description,
        currencyCode: "USD",
        exchangeRate: 1,
      });
      success("Expense claim drafted successfully!");
      setCreateOpen(false);
      setClaimForm({
        employeeId: "",
        claimDate: new Date().toISOString().split("T")[0],
        description: "",
      });
      setSelectedClaim(res.data);
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create claim");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim || !lineForm.expenseAccountId || lineForm.amount <= 0) {
      error("Account and positive amount are required");
      return;
    }
    try {
      await financeApi.addExpenseClaimLine(selectedClaim.id, {
        expenseAccountId: lineForm.expenseAccountId,
        expenseDate: lineForm.expenseDate,
        description: lineForm.description || "Expense item",
        amount: Number(lineForm.amount),
        currencyCode: "USD",
        exchangeRate: 1,
      });
      success("Line added to claim!");
      setLineForm({
        expenseAccountId: "",
        expenseDate: new Date().toISOString().split("T")[0],
        description: "",
        amount: 0,
      });
      const updated = await financeApi.getExpenseClaim(selectedClaim.id);
      setSelectedClaim(updated.data);
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to add line");
    }
  };

  const handleApprove = async (id: string) => {
    try {
      await financeApi.approveExpenseClaim(id);
      success("Claim approved!");
      if (selectedClaim?.id === id) {
        const updated = await financeApi.getExpenseClaim(id);
        setSelectedClaim(updated.data);
      }
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Approval failed");
    }
  };

  const handlePay = async (id: string) => {
    try {
      await financeApi.payExpenseClaim(id);
      success("Claim marked as paid and journal entry posted!");
      if (selectedClaim?.id === id) {
        const updated = await financeApi.getExpenseClaim(id);
        setSelectedClaim(updated.data);
      }
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Payment failed");
    }
  };

  const columns: Column<ExpenseClaim>[] = [
    {
      header: "Claim #",
      accessor: (r) => <span className="claim-number">{r.claimNumber}</span>,
      sortable: true,
    },
    {
      header: "Employee",
      accessor: (r) => r.employeeName,
      sortable: true,
    },
    {
      header: "Date",
      accessor: (r) => new Date(r.claimDate).toLocaleDateString(),
      sortable: true,
    },
    {
      header: "Description",
      accessor: (r) => r.description,
    },
    {
      header: "Amount",
      accessor: (r) => (
        <span className="claim-amount">
          ${Number(r.totalAmount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      ),
      sortable: true,
    },
    {
      header: "Status",
      accessor: (r) => <StatusBadge status={r.status} size="sm" />,
      sortable: true,
    },
    {
      header: "Action",
      accessor: (r) => (
        <button className="details-btn" onClick={() => setSelectedClaim(r)}>
          Review Details
        </button>
      ),
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Expense Claims…" />;

  return (
    <div className="claims-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Employee Expense Claims</h1>
          <p className="page-desc">
            Reimbursement requests, managerial approvals, and ledger settlements
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          + New Expense Claim
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Total Claims"
          value={summary?.totalClaims || claims.length}
          color="blue"
          icon="📋"
        />
        <StatCard
          title="Pending Review"
          value={summary?.pendingApproval || claims.filter((c) => c.status === "Submitted").length}
          color="yellow"
          icon="⏳"
        />
        <StatCard
          title="Approved (Ready to Pay)"
          value={`$${(summary?.totalApprovedAmount || 0).toLocaleString()}`}
          color="green"
          icon="✓"
        />
        <StatCard
          title="Disbursed (Paid)"
          value={`$${(summary?.totalPaidAmount || 0).toLocaleString()}`}
          color="purple"
          icon="💵"
        />
      </div>

      <div className="filter-row">
        <label className="filter-label">
          Filter by Status:
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="filter-select">
            <option value="all">All Claims</option>
            <option value="Draft">Draft</option>
            <option value="Submitted">Submitted (Pending)</option>
            <option value="Approved">Approved</option>
            <option value="Paid">Paid</option>
            <option value="Rejected">Rejected</option>
          </select>
        </label>
      </div>

      <DataTable
        columns={columns}
        data={claims}
        searchPlaceholder="Search claims by number, employee or purpose..."
        pageSize={15}
        emptyMessage="No expense claims match this filter."
      />

      {/* Details / Review Modal */}
      <Modal
        isOpen={!!selectedClaim}
        onClose={() => setSelectedClaim(null)}
        title={`Expense Claim: ${selectedClaim?.claimNumber}`}
        size="lg"
      >
        {selectedClaim && (
          <div>
            <div className="claim-meta">
              <div>
                <strong>Employee:</strong> {selectedClaim.employeeName}
              </div>
              <div>
                <strong>Date:</strong> {new Date(selectedClaim.claimDate).toLocaleDateString()}
              </div>
              <div>
                <strong>Total:</strong> ${Number(selectedClaim.totalAmount).toFixed(2)}
              </div>
              <div>
                <strong>Status:</strong> <StatusBadge status={selectedClaim.status} size="sm" />
              </div>
            </div>

            <h4 style={{ margin: "16px 0 8px" }}>Claim Line Items</h4>
            <table className="lines-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Amount ($)</th>
                </tr>
              </thead>
              <tbody>
                {selectedClaim.lines?.map((l) => (
                  <tr key={l.id}>
                    <td>{l.expenseAccountName || l.expenseAccountCode}</td>
                    <td>{new Date(l.expenseDate).toLocaleDateString()}</td>
                    <td>{l.description}</td>
                    <td>${Number(l.amount).toFixed(2)}</td>
                  </tr>
                ))}
                {(!selectedClaim.lines || selectedClaim.lines.length === 0) && (
                  <tr>
                    <td colSpan={4} style={{ textAlign: "center", color: "#9ca3af" }}>
                      No items added yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* If Draft, allow adding lines */}
            {selectedClaim.status === "Draft" && (
              <form onSubmit={handleAddLine} className="add-line-box">
                <h5>+ Add Expense Receipt</h5>
                <div className="add-line-fields">
                  <select
                    value={lineForm.expenseAccountId}
                    onChange={(e) => setLineForm({ ...lineForm, expenseAccountId: e.target.value })}
                    required
                    className="select-field"
                  >
                    <option value="">Select Expense Account...</option>
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.code} — {a.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="Amount"
                    value={lineForm.amount || ""}
                    onChange={(e) => setLineForm({ ...lineForm, amount: Number(e.target.value) })}
                    required
                    className="amount-input"
                  />
                  <input
                    type="text"
                    placeholder="Receipt description..."
                    value={lineForm.description}
                    onChange={(e) => setLineForm({ ...lineForm, description: e.target.value })}
                    className="desc-input"
                  />
                  <button type="submit" className="btn btn-secondary btn-sm">
                    Add Line
                  </button>
                </div>
              </form>
            )}

            {/* Workflow Action Buttons */}
            <div className="workflow-actions">
              {selectedClaim.status === "Draft" && (
                <button
                  className="btn btn-primary"
                  onClick={async () => {
                    await financeApi.submitExpenseClaim(selectedClaim.id);
                    success("Claim submitted for managerial approval!");
                    const updated = await financeApi.getExpenseClaim(selectedClaim.id);
                    setSelectedClaim(updated.data);
                    loadData();
                  }}
                >
                  Submit for Approval →
                </button>
              )}
              {selectedClaim.status === "Submitted" && (
                <button
                  className="btn btn-success"
                  onClick={() => handleApprove(selectedClaim.id)}
                >
                  ✓ Approve Claim
                </button>
              )}
              {selectedClaim.status === "Approved" && (
                <button className="btn btn-primary" onClick={() => handlePay(selectedClaim.id)}>
                  💳 Disburse / Mark as Paid
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Create New Expense Claim">
        <form onSubmit={handleCreateSubmit}>
          <FormField
            label="Claimant Employee"
            name="employeeId"
            type="select"
            value={claimForm.employeeId}
            onChange={(e) => setClaimForm({ ...claimForm, employeeId: e.target.value })}
            options={employees.map((emp) => ({ value: emp.id, label: emp.fullName }))}
            placeholder="Select employee..."
            required
          />
          <FormField
            label="Claim Date"
            name="claimDate"
            type="date"
            value={claimForm.claimDate}
            onChange={(e) => setClaimForm({ ...claimForm, claimDate: e.target.value })}
            required
          />
          <FormField
            label="Purpose / Summary"
            name="description"
            value={claimForm.description}
            onChange={(e) => setClaimForm({ ...claimForm, description: e.target.value })}
            placeholder="e.g. Q3 Sales Conference Travel Expenses"
            required
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Creating…" : "Draft Claim"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .claims-container {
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

        .btn-success {
          background: #059669;
          color: #ffffff;
        }

        .btn-success:hover {
          background: #047857;
        }

        .btn-sm {
          padding: 6px 12px;
          font-size: 13px;
        }

        .kpi-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .filter-row {
          margin-bottom: 16px;
        }

        .filter-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #4b5563;
        }

        .filter-select {
          padding: 6px 10px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .claim-number {
          font-family: monospace;
          color: #2563eb;
          font-weight: 600;
        }

        .claim-amount {
          font-family: monospace;
          font-weight: 600;
          color: #111827;
        }

        .details-btn {
          background: #eff6ff;
          color: #2563eb;
          border: 1px solid #bfdbfe;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 12px;
          cursor: pointer;
        }

        .claim-meta {
          display: flex;
          gap: 24px;
          padding: 12px 16px;
          background: #f9fafb;
          border-radius: 8px;
          font-size: 13px;
        }

        .lines-table {
          width: 100%;
          border-collapse: collapse;
          font-size: 13px;
          margin-bottom: 16px;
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

        .add-line-box {
          background: #f8fafc;
          border: 1px dashed #cbd5e1;
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 16px;
        }

        .add-line-box h5 {
          margin: 0 0 8px;
          font-size: 13px;
          color: #334155;
        }

        .add-line-fields {
          display: flex;
          gap: 8px;
        }

        .select-field {
          flex: 2;
          padding: 6px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .amount-input {
          width: 100px;
          padding: 6px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .desc-input {
          flex: 2;
          padding: 6px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .workflow-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 20px;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .claims-container {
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
