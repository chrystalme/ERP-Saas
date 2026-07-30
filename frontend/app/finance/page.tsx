"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LoadingSpinner from "@/components/LoadingSpinner";
import { api, financeApi, Account, CreateAccountDto, ExpenseClaim, ExpenseClaimLine, CreateExpenseClaimDto, AddExpenseClaimLineDto, ExpenseClaimSummaryDto, UpdateExpenseClaimDto, AskForDetailsDto } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";
import { getRoleHomeRoute } from "@/lib/roleRoutes";

type Tab = "accounts" | "journal-entries" | "expense-claims";

interface ExpenseClaimFormData {
  employeeId: string;
  claimDate: string;
  description: string;
  currencyCode: string;
  exchangeRate: number;
}

interface ExpenseClaimLineFormData {
  expenseAccountId: string;
  expenseDate: string;
  description: string;
  amount: number;
  currencyCode: string;
  exchangeRate: number;
  receiptReference: string;
}

export default function FinancePage() {
  const router = useRouter();
  const { user, hasRole } = useAuth();
  const canManageAccounts = hasRole(["FinanceAdmin", "Admin"]);
  const canViewAllFinance = hasRole(["FinanceAdmin", "FinanceApprover", "FinanceViewer", "Employee", "Admin"]);
  const canSubmitClaims = hasRole(["Employee", "FinanceAdmin", "FinanceApprover", "FinanceViewer"]);
  const [activeTab, setActiveTab] = useState<Tab>("accounts");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Accounts state
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [showAccountForm, setShowAccountForm] = useState(false);
  const [accountFormData, setAccountFormData] = useState<CreateAccountDto>({
    code: "", name: "", type: "Asset", currencyCode: "USD", parentAccountId: undefined
  });
  const [accountFormErrors, setAccountFormErrors] = useState<Record<string, string>>({});
  const [accountSubmitting, setAccountSubmitting] = useState(false);

  // Expense Claims state
  const [expenseClaims, setExpenseClaims] = useState<ExpenseClaim[]>([]);
  const [expenseClaimSummary, setExpenseClaimSummary] = useState<ExpenseClaimSummaryDto | null>(null);
  const [claimFilter, setClaimFilter] = useState<string>("all");
  const [selectedClaim, setSelectedClaim] = useState<ExpenseClaim | null>(null);
  const [showCreateClaimForm, setShowCreateClaimForm] = useState(false);
  const [claimFormData, setClaimFormData] = useState<ExpenseClaimFormData>({
    employeeId: "", claimDate: new Date().toISOString().split("T")[0], description: "",
    currencyCode: "USD", exchangeRate: 1
  });
  const [claimFormErrors, setClaimFormErrors] = useState<Record<string, string | number>>({});
  const [claimSubmitting, setClaimSubmitting] = useState(false);
  const [employees, setEmployees] = useState<{ id: string; employeeNumber: string; fullName: string }[]>([]);
  const [expenseAccounts, setExpenseAccounts] = useState<Account[]>([]);

  // Add line form state
  const [lineFormData, setLineFormData] = useState<ExpenseClaimLineFormData>({
    expenseAccountId: "", expenseDate: new Date().toISOString().split("T")[0], description: "",
    amount: 0, currencyCode: "USD", exchangeRate: 1, receiptReference: ""
  });
  const [lineFormErrors, setLineFormErrors] = useState<Record<string, string>>({});
  const [lineSubmitting, setLineSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [accountsRes, employeesRes, claimsRes, summaryRes, accountsForLinesRes] = await Promise.all([
        financeApi.listAccounts(),
        api.get("/hr/employees"),
        financeApi.listExpenseClaims(claimFilter === "all" ? undefined : claimFilter),
        financeApi.getExpenseClaimsSummary(),
        financeApi.listAccounts()
      ]);
      setAccounts(accountsRes.data);
      setEmployees(employeesRes.data.map((e: any) => ({ id: e.id, employeeNumber: e.employeeNumber, fullName: e.fullName })));
      setExpenseClaims(claimsRes.data);
      setExpenseClaimSummary(summaryRes.data);
      setExpenseAccounts(accountsForLinesRes.data.filter((a: Account) => a.type === "Expense"));
    } catch (e: any) {
      if (e.response?.status === 401) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return;
      }
      setError(e.response?.data?.error || "Failed to load data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("erp_token")) {
      window.location.href = "/login";
      return;
    }
    if (user && !canViewAllFinance && canSubmitClaims && activeTab === "accounts") {
      setActiveTab("expense-claims");
    }
    if (user && !canViewAllFinance && !canSubmitClaims) {
      router.replace(getRoleHomeRoute(user.role));
      return;
    }
    loadData();
  }, [claimFilter, user, canViewAllFinance, canSubmitClaims, router, activeTab]);

  // Account form handlers
  const validateAccountForm = (): boolean => {
    const errors: Partial<CreateAccountDto> = {};
    if (!accountFormData.code.trim()) errors.code = "Code is required";
    if (!accountFormData.name.trim()) errors.name = "Name is required";
    if (!["Asset", "Liability", "Equity", "Revenue", "Expense"].includes(accountFormData.type)) {
      errors.type = "Invalid account type" as CreateAccountDto["type"];
    }
    if (!accountFormData.currencyCode.trim()) errors.currencyCode = "Currency is required";
    setAccountFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAccountForm()) return;
    setAccountSubmitting(true);
    try {
      await financeApi.createAccount(accountFormData);
      setAccountFormData({ code: "", name: "", type: "Asset", currencyCode: "USD", parentAccountId: undefined });
      setShowAccountForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create account. Please try again.";
      setError(msg);
    } finally {
      setAccountSubmitting(false);
    }
  };

  const handleAccountChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setAccountFormData(prev => ({ ...prev, [name]: value }));
    if (accountFormErrors[name]) {
      setAccountFormErrors(prev => { const next = { ...prev }; delete next[name]; return next; });
    }
  };

  // Expense Claim form handlers
  const validateClaimForm = (): boolean => {
      const errors: Record<string, string> = {};
      if (!claimFormData.employeeId) errors.employeeId = "Employee is required";
      if (!claimFormData.claimDate) errors.claimDate = "Claim date is required";
      if (!claimFormData.description.trim()) errors.description = "Description is required";
      if (!claimFormData.currencyCode.trim()) errors.currencyCode = "Currency is required";
      if (claimFormData.exchangeRate <= 0) errors.exchangeRate = "Exchange rate must be positive";
      setClaimFormErrors(errors);
      return Object.keys(errors).length === 0;
    };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateClaimForm()) return;
    setClaimSubmitting(true);
    try {
      const claim = await financeApi.createExpenseClaim(claimFormData);
      setClaimFormData({ employeeId: "", claimDate: new Date().toISOString().split("T")[0], description: "", currencyCode: "USD", exchangeRate: 1 });
      setShowCreateClaimForm(false);
      setSelectedClaim(claim.data);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create expense claim. Please try again.";
      setError(msg);
    } finally {
      setClaimSubmitting(false);
    }
  };

  const handleClaimChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const numericFields = ["exchangeRate"];
    const processedValue = numericFields.includes(name) ? parseFloat(value) || 0 : value;
    setClaimFormData(prev => ({ ...prev, [name]: processedValue }));
    if (claimFormErrors[name]) {
      setClaimFormErrors(prev => { const next = { ...prev }; delete next[name]; return next; });
    }
  };

  // Line form handlers
  const validateLineForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!lineFormData.expenseAccountId) errors.expenseAccountId = "Expense account is required";
    if (!lineFormData.expenseDate) errors.expenseDate = "Expense date is required";
    if (!lineFormData.description.trim()) errors.description = "Description is required";
    if (lineFormData.amount <= 0) errors.amount = "Amount must be positive";
    if (!lineFormData.currencyCode.trim()) errors.currencyCode = "Currency is required";
    if (lineFormData.exchangeRate <= 0) errors.exchangeRate = "Exchange rate must be positive";
    setLineFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddLine = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLineForm() || !selectedClaim) return;
    setLineSubmitting(true);
    try {
      await financeApi.addExpenseClaimLine(selectedClaim.id, lineFormData);
      setLineFormData({ expenseAccountId: "", expenseDate: new Date().toISOString().split("T")[0], description: "", amount: 0, currencyCode: "USD", exchangeRate: 1, receiptReference: "" });
      await loadData();
      // Refresh selected claim
      const claimRes = await financeApi.getExpenseClaim(selectedClaim.id);
      setSelectedClaim(claimRes.data);
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to add line. Please try again.";
      setError(msg);
    } finally {
      setLineSubmitting(false);
    }
  };

  const handleLineChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const numericFields = ["amount", "exchangeRate"];
    const processedValue = numericFields.includes(name) ? parseFloat(value) || 0 : value;
    setLineFormData(prev => ({ ...prev, [name]: processedValue }));
    if (lineFormErrors[name]) {
      setLineFormErrors(prev => { const next = { ...prev }; delete next[name]; return next; });
    }
  };

  // Claim actions
  const handleSubmitClaim = async (id: string) => {
    try {
      await financeApi.submitExpenseClaim(id);
      await loadData();
      const claimRes = await financeApi.getExpenseClaim(id);
      setSelectedClaim(claimRes.data);
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to submit claim.";
      setError(msg);
    }
  };

  const handleApproveClaim = async (id: string) => {
    try {
      await financeApi.approveExpenseClaim(id);
      await loadData();
      const claimRes = await financeApi.getExpenseClaim(id);
      setSelectedClaim(claimRes.data);
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to approve claim.";
      setError(msg);
    }
  };

  const [rejectReason, setRejectReason] = useState("");
  const [showRejectModal, setShowRejectModal] = useState<string | null>(null);
  const [askDetailsReason, setAskDetailsReason] = useState("");
  const [showAskDetailsModal, setShowAskDetailsModal] = useState<string | null>(null);

  const handleOpenRejectModal = (id: string) => {
    setShowRejectModal(id);
    setRejectReason("");
  };

  const handleOpenAskDetailsModal = (id: string) => {
    setShowAskDetailsModal(id);
    setAskDetailsReason("");
  };

  const handleRejectClaim = async () => {
    if (!showRejectModal || !rejectReason.trim()) return;
    try {
      await financeApi.rejectExpenseClaim(showRejectModal, rejectReason);
      setShowRejectModal(null);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to reject claim.";
      setError(msg);
    }
  };

  const handleAskForDetails = async () => {
    if (!showAskDetailsModal || !askDetailsReason.trim()) return;
    try {
      await financeApi.askForDetails(showAskDetailsModal, askDetailsReason.trim());
      setShowAskDetailsModal(null);
      await loadData();
      const claimRes = await financeApi.getExpenseClaim(showAskDetailsModal);
      setSelectedClaim(claimRes.data);
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to ask for details.";
      setError(msg);
    }
  };

  const handlePayClaim = async (id: string) => {
    try {
      await financeApi.payExpenseClaim(id);
      await loadData();
      const claimRes = await financeApi.getExpenseClaim(id);
      setSelectedClaim(claimRes.data);
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to pay claim.";
      setError(msg);
    }
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "Submitted": return "badge-submitted";
      case "Approved": return "badge-approved";
      case "Rejected": return "badge-rejected";
      case "Paid": return "badge-paid";
      default: return "badge-default";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Draft": return "#9ca3af";
      case "Submitted": return "#3b82f6";
      case "Approved": return "#22c55e";
      case "Rejected": return "#ef4444";
      case "Paid": return "#8b5cf6";
      default: return "#6b7280";
    }
  };

  if (loading) return <LoadingSpinner label="Loading finance data…" />;
  if (error) return (
    <div className="container">
      <div className="error-card">
        <div className="error-icon">⚠️</div>
        <h3>Failed to load</h3>
        <p>{error}</p>
        <button onClick={loadData}>Retry</button>
      </div>
    </div>
  );

  return (
    <>
      <div className="container">
        <div className="page-header">
          <h1>Finance</h1>
        </div>

        {/* Tab Navigation */}
        <div className="tab-nav">
          <button className={activeTab === "accounts" ? "active" : ""} onClick={() => setActiveTab("accounts")}>
            Chart of Accounts
          </button>
          <button className={activeTab === "journal-entries" ? "active" : ""} onClick={() => setActiveTab("journal-entries")}>
            Journal Entries
          </button>
          <button className={activeTab === "expense-claims" ? "active" : ""} onClick={() => setActiveTab("expense-claims")}>
            Expense Claims
            {expenseClaimSummary && expenseClaimSummary.pendingApproval > 0 && (
              <span className="tab-badge">{expenseClaimSummary.pendingApproval}</span>
            )}
          </button>
        </div>

        {activeTab === "accounts" && canManageAccounts && (
          <>
            <div className="card-header">
              <h2>Chart of Accounts</h2>
              {hasRole(["FinanceAdmin", "Admin"]) && (
                <button className="btn-primary" onClick={() => setShowAccountForm(!showAccountForm)}>
                  {showAccountForm ? "Cancel" : "Add Account"}
                </button>
              )}
            </div>

            {showAccountForm && (
              <div className="card form-card">
                <h3>Create Account</h3>
                <form onSubmit={handleAccountSubmit}>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="code">Code <span className="required">*</span></label>
                      <input id="code" name="code" type="text" placeholder="e.g., 1000" value={accountFormData.code} onChange={handleAccountChange} autoFocus disabled={accountSubmitting} />
                      {accountFormErrors.code && <span className="error-text">{accountFormErrors.code}</span>}
                    </div>
                    <div className="form-group">
                      <label htmlFor="name">Name <span className="required">*</span></label>
                      <input id="name" name="name" type="text" placeholder="e.g., Cash - Operating Account" value={accountFormData.name} onChange={handleAccountChange} disabled={accountSubmitting} />
                      {accountFormErrors.name && <span className="error-text">{accountFormErrors.name}</span>}
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label htmlFor="type">Type <span className="required">*</span></label>
                      <select id="type" name="type" value={accountFormData.type} onChange={handleAccountChange} disabled={accountSubmitting}>
                        <option value="Asset">Asset</option>
                        <option value="Liability">Liability</option>
                        <option value="Equity">Equity</option>
                        <option value="Revenue">Revenue</option>
                        <option value="Expense">Expense</option>
                      </select>
                      {accountFormErrors.type && <span className="error-text">{accountFormErrors.type}</span>}
                    </div>
                    <div className="form-group">
                      <label htmlFor="currencyCode">Currency <span className="required">*</span></label>
                      <input id="currencyCode" name="currencyCode" type="text" placeholder="ISO 4217 (USD, EUR, GBP)" value={accountFormData.currencyCode} onChange={handleAccountChange} disabled={accountSubmitting} maxLength={3} />
                      {accountFormErrors.currencyCode && <span className="error-text">{accountFormErrors.currencyCode}</span>}
                    </div>
                  </div>
                  <div className="form-actions">
                    <button type="submit" className="btn-primary" disabled={accountSubmitting}>
                      {accountSubmitting ? "Creating…" : "Create Account"}
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="card table-card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Currency</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts.length === 0 ? (
                      <tr><td colSpan={5} className="empty-state">No accounts found. Create your first account.</td></tr>
                    ) : (
                      accounts.map((a) => (
                        <tr key={a.id}>
                          <td><code>{a.code}</code></td>
                          <td>{a.name}</td>
                          <td><span className={`badge badge-${a.type.toLowerCase()}`}>{a.type}</span></td>
                          <td>{a.currencyCode}</td>
                          <td><span className={a.isActive ? "badge badge-active" : "badge badge-inactive"}>
                            {a.isActive ? "Active" : "Inactive"}
                          </span></td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {activeTab === "journal-entries" && (
          <div className="card">
            <h2>Journal Entries</h2>
            <p className="empty-state">Journal entries view coming soon. Use the API directly for now.</p>
          </div>
        )}

        {activeTab === "expense-claims" && (
          <>
            {/* Summary Cards */}
            {expenseClaimSummary && (
              <div className="summary-grid">
                <div className="summary-card">
                  <span className="summary-value">{expenseClaimSummary.totalClaims}</span>
                  <span className="summary-label">Total Claims</span>
                </div>
                <div className="summary-card pending">
                  <span className="summary-value">{expenseClaimSummary.pendingApproval}</span>
                  <span className="summary-label">Pending Approval</span>
                </div>
                <div className="summary-card">
                  <span className="summary-value">${expenseClaimSummary.totalPendingAmount.toLocaleString()}</span>
                  <span className="summary-label">Pending Amount</span>
                </div>
                <div className="summary-card approved">
                  <span className="summary-value">${expenseClaimSummary.totalApprovedAmount.toLocaleString()}</span>
                  <span className="summary-label">Approved Amount</span>
                </div>
                <div className="summary-card paid">
                  <span className="summary-value">${expenseClaimSummary.totalPaidAmount.toLocaleString()}</span>
                  <span className="summary-label">Paid Amount</span>
                </div>
              </div>
            )}

            {/* Filter */}
            <div className="card-header">
              <h2>Expense Claims</h2>
              <div className="filter-group">
                <select value={claimFilter} onChange={(e) => setClaimFilter(e.target.value)} className="filter-select">
                  <option value="all">All Statuses</option>
                  <option value="Draft">Draft</option>
                  <option value="Submitted">Submitted</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Paid">Paid</option>
                </select>
                <button className="btn-primary" onClick={() => setShowCreateClaimForm(true)}>
                  New Claim
                </button>
              </div>
            </div>

            {/* Claims Table */}
            <div className="card table-card">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Claim #</th>
                      <th>Employee</th>
                      <th>Date</th>
                      <th>Description</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenseClaims.length === 0 ? (
                      <tr><td colSpan={7} className="empty-state">No expense claims found.</td></tr>
                    ) : (
                      expenseClaims.map((claim) => (
                        <tr key={claim.id} onClick={() => {
                          financeApi.getExpenseClaim(claim.id).then(res => setSelectedClaim(res.data));
                        }} style={{ cursor: "pointer" }}>
                          <td><code>{claim.claimNumber}</code></td>
                          <td>{claim.employeeName || claim.employeeId}</td>
                          <td>{new Date(claim.claimDate).toLocaleDateString()}</td>
                          <td>{claim.description}</td>
                          <td>{claim.currencyCode} {claim.totalAmount.toLocaleString()}</td>
                          <td>
                            <span className={`status-badge ${getStatusBadgeClass(claim.status)}`} style={{ background: getStatusColor(claim.status) + "20", color: getStatusColor(claim.status) }}>
                              {claim.status}
                            </span>
                          </td>
                          <td>
                            <div className="action-buttons">
                              {claim.status === "Draft" && (
                                <>
                                  <button className="btn-icon" onClick={(e) => { e.stopPropagation(); setSelectedClaim(claim); }}>✏️</button>
                                  <button className="btn-icon btn-submit" onClick={(e) => { e.stopPropagation(); handleSubmitClaim(claim.id); }}>📤</button>
                                </>
                              )}
                              {claim.status === "Submitted" && hasRole(["FinanceAdmin", "Admin"]) && (
                                <>
                                  <button className="btn-icon btn-question" onClick={(e) => { e.stopPropagation(); handleOpenAskDetailsModal(claim.id); }}>❓</button>
                                  <button className="btn-icon btn-approve" onClick={(e) => { e.stopPropagation(); handleApproveClaim(claim.id); }}>✅</button>
                                  <button className="btn-icon btn-reject" onClick={(e) => { e.stopPropagation(); handleOpenRejectModal(claim.id); }}>❌</button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Create Claim Form Modal */}
            {showCreateClaimForm && (
              <div className="modal-overlay" onClick={() => setShowCreateClaimForm(false)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3>Create Expense Claim</h3>
                    <button className="modal-close" onClick={() => setShowCreateClaimForm(false)}>×</button>
                  </div>
                  <form onSubmit={handleClaimSubmit}>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="employeeId">Employee <span className="required">*</span></label>
                        <select id="employeeId" name="employeeId" value={claimFormData.employeeId} onChange={handleClaimChange} required disabled={claimSubmitting}>
                          <option value="">Select employee</option>
                          {employees.map(e => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.fullName}</option>)}
                        </select>
                        {claimFormErrors.employeeId && <span className="error-text">{claimFormErrors.employeeId}</span>}
                      </div>
                      <div className="form-group">
                        <label htmlFor="claimDate">Claim Date <span className="required">*</span></label>
                        <input id="claimDate" name="claimDate" type="date" value={claimFormData.claimDate} onChange={handleClaimChange} required disabled={claimSubmitting} />
                        {claimFormErrors.claimDate && <span className="error-text">{claimFormErrors.claimDate}</span>}
                      </div>
                    </div>
                    <div className="form-group">
                      <label htmlFor="description">Description <span className="required">*</span></label>
                      <textarea id="description" name="description" placeholder="Business purpose of this expense claim" value={claimFormData.description} onChange={handleClaimChange} rows={3} required disabled={claimSubmitting} />
                      {claimFormErrors.description && <span className="error-text">{claimFormErrors.description}</span>}
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label htmlFor="currencyCode">Currency <span className="required">*</span></label>
                        <input id="currencyCode" name="currencyCode" type="text" placeholder="ISO 4217" value={claimFormData.currencyCode} onChange={handleClaimChange} required disabled={claimSubmitting} maxLength={3} />
                        {claimFormErrors.currencyCode && <span className="error-text">{claimFormErrors.currencyCode}</span>}
                      </div>
                      <div className="form-group">
                        <label htmlFor="exchangeRate">Exchange Rate <span className="required">*</span></label>
                        <input id="exchangeRate" name="exchangeRate" type="number" step="0.000001" min="0.000001" value={claimFormData.exchangeRate} onChange={(e) => handleClaimChange(e)} required disabled={claimSubmitting} />
                        {claimFormErrors.exchangeRate && <span className="error-text">{claimFormErrors.exchangeRate}</span>}
                      </div>
                    </div>
                    <div className="form-actions">
                      <button type="button" className="btn-secondary" onClick={() => setShowCreateClaimForm(false)}>Cancel</button>
                      <button type="submit" className="btn-primary" disabled={claimSubmitting}>
                        {claimSubmitting ? "Creating…" : "Create Claim"}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Claim Detail Modal */}
            {selectedClaim && (
              <div className="modal-overlay" onClick={() => setSelectedClaim(null)}>
                <div className="modal modal-large" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3>{selectedClaim.claimNumber} - {selectedClaim.description}</h3>
                    <button className="modal-close" onClick={() => setSelectedClaim(null)}>×</button>
                  </div>
                  <div className="modal-body">
                    <div className="claim-detail-header">
                      <div className="claim-info">
                        <div className="claim-info-row">
                          <span className="label">Employee:</span>
                          <span>{selectedClaim.employeeName || selectedClaim.employeeId}</span>
                        </div>
                        <div className="claim-info-row">
                          <span className="label">Claim Date:</span>
                          <span>{new Date(selectedClaim.claimDate).toLocaleDateString()}</span>
                        </div>
                        <div className="claim-info-row">
                          <span className="label">Total Amount:</span>
                          <span className="amount">{selectedClaim.currencyCode} {selectedClaim.totalAmount.toLocaleString()}</span>
                        </div>
                        <div className="claim-info-row">
                          <span className="label">Status:</span>
                          <span className={`status-badge ${getStatusBadgeClass(selectedClaim.status)}`} style={{ background: getStatusColor(selectedClaim.status) + "20", color: getStatusColor(selectedClaim.status) }}>
                            {selectedClaim.status}
                          </span>
                        </div>
                        {selectedClaim.rejectionReason && (
                          <div className="claim-info-row rejection">
                            <span className="label">Rejection Reason:</span>
                            <span className="rejection-text">{selectedClaim.rejectionReason}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Lines Table */}
                    <h4>Expense Lines</h4>
                    <div className="table-wrapper">
                      <table>
                        <thead>
                          <tr>
                            <th>Account</th>
                            <th>Date</th>
                            <th>Description</th>
                            <th>Amount</th>
                            <th>Base Currency</th>
                            <th>Receipt</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedClaim.lines.length === 0 ? (
                            <tr><td colSpan={6} className="empty-state">No lines added yet.</td></tr>
                          ) : (
                            selectedClaim.lines.map((line) => (
                              <tr key={line.id}>
                                <td>{line.expenseAccountCode} - {line.expenseAccountName}</td>
                                <td>{new Date(line.expenseDate).toLocaleDateString()}</td>
                                <td>{line.description}</td>
                                <td>{line.currencyCode} {line.amount.toLocaleString()}</td>
                                <td>{line.amountBaseCurrency.toLocaleString()}</td>
                                <td>{line.receiptReference || "-"}</td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Add Line Form */}
                    {selectedClaim.status === "Draft" && (
                      <div className="add-line-form">
                        <h4>Add Expense Line</h4>
                        <form onSubmit={handleAddLine}>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="expenseAccountId">Expense Account <span className="required">*</span></label>
                              <select id="expenseAccountId" name="expenseAccountId" value={lineFormData.expenseAccountId} onChange={handleLineChange} required disabled={lineSubmitting}>
                                <option value="">Select expense account</option>
                                {expenseAccounts.map(a => <option key={a.id} value={a.id}>{a.code} - {a.name}</option>)}
                              </select>
                              {lineFormErrors.expenseAccountId && <span className="error-text">{lineFormErrors.expenseAccountId}</span>}
                            </div>
                            <div className="form-group">
                              <label htmlFor="expenseDate">Expense Date <span className="required">*</span></label>
                              <input id="expenseDate" name="expenseDate" type="date" value={lineFormData.expenseDate} onChange={handleLineChange} required disabled={lineSubmitting} />
                              {lineFormErrors.expenseDate && <span className="error-text">{lineFormErrors.expenseDate}</span>}
                            </div>
                          </div>
                          <div className="form-group">
                            <label htmlFor="lineDescription">Description <span className="required">*</span></label>
                            <input id="lineDescription" name="description" type="text" placeholder="e.g., Taxi to airport, Hotel 2 nights" value={lineFormData.description} onChange={handleLineChange} required disabled={lineSubmitting} />
                            {lineFormErrors.description && <span className="error-text">{lineFormErrors.description}</span>}
                          </div>
                          <div className="form-row">
                            <div className="form-group">
                              <label htmlFor="amount">Amount <span className="required">*</span></label>
                              <input id="amount" name="amount" type="number" step="0.01" min="0.01" value={lineFormData.amount} onChange={(e) => handleLineChange(e)} required disabled={lineSubmitting} />
                              {lineFormErrors.amount && <span className="error-text">{lineFormErrors.amount}</span>}
                            </div>
                            <div className="form-group">
                              <label htmlFor="lineCurrencyCode">Currency <span className="required">*</span></label>
                              <input id="lineCurrencyCode" name="currencyCode" type="text" placeholder="ISO 4217" value={lineFormData.currencyCode} onChange={handleLineChange} required disabled={lineSubmitting} maxLength={3} />
                              {lineFormErrors.currencyCode && <span className="error-text">{lineFormErrors.currencyCode}</span>}
                            </div>
                            <div className="form-group">
                              <label htmlFor="lineExchangeRate">Exchange Rate <span className="required">*</span></label>
                              <input id="lineExchangeRate" name="exchangeRate" type="number" step="0.000001" min="0.000001" value={lineFormData.exchangeRate} onChange={(e) => handleLineChange(e)} required disabled={lineSubmitting} />
                              {lineFormErrors.exchangeRate && <span className="error-text">{lineFormErrors.exchangeRate}</span>}
                            </div>
                          </div>
                          <div className="form-group">
                            <label htmlFor="receiptReference">Receipt Reference</label>
                            <input id="receiptReference" name="receiptReference" type="text" placeholder="Receipt number or file reference" value={lineFormData.receiptReference} onChange={handleLineChange} disabled={lineSubmitting} />
                          </div>
                          <div className="form-actions">
                            <button type="submit" className="btn-primary" disabled={lineSubmitting}>
                              {lineSubmitting ? "Adding…" : "Add Line"}
                            </button>
                          </div>
                        </form>
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="claim-actions">
                      {selectedClaim.status === "Draft" && (
                        <button className="btn-primary" onClick={() => handleSubmitClaim(selectedClaim.id)}>Submit for Approval</button>
                      )}
                      {selectedClaim.status === "Submitted" && hasRole(["FinanceAdmin", "FinanceApprover", "Admin"]) && (
                        <>
                          <button className="btn-success" onClick={() => handleApproveClaim(selectedClaim.id)}>Approve</button>
                          <button className="btn-danger" onClick={() => handleOpenRejectModal(selectedClaim.id)}>Reject</button>
                          <button className="btn-secondary" onClick={() => handleOpenAskDetailsModal(selectedClaim.id)}>Ask for Details</button>
                        </>
                      )}
                      {selectedClaim.status === "Approved" && hasRole(["FinanceAdmin", "FinanceApprover", "Admin"]) && (
                        <button className="btn-primary" onClick={() => handlePayClaim(selectedClaim.id)}>Mark as Paid</button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Reject Modal */}
            {showRejectModal && (
              <div className="modal-overlay" onClick={() => setShowRejectModal(null)}>
                <div className="modal" onClick={(e) => e.stopPropagation()}>
                  <div className="modal-header">
                    <h3>Reject Expense Claim</h3>
                    <button className="modal-close" onClick={() => setShowRejectModal(null)}>×</button>
                  </div>
                  <form onSubmit={(e) => { e.preventDefault(); handleRejectClaim(); }}>
                    <div className="form-group">
                      <label htmlFor="rejectReason">Reason for Rejection <span className="required">*</span></label>
                      <textarea id="rejectReason" name="rejectReason" placeholder="Enter reason for rejection" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={4} required />
                    </div>
                    <div className="form-actions">
                      <button type="button" className="btn-secondary" onClick={() => setShowRejectModal(null)}>Cancel</button>
                      <button type="submit" className="btn-danger">Reject Claim</button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <style jsx>{`
        .container { max-width: 1400px; margin: 0 auto; padding: 0 24px 32px; }
        .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .page-header h1 { margin: 0; font-size: 28px; font-weight: 700; color: #1f2933; }

        .tab-nav { display: flex; gap: 8px; margin-bottom: 24px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
        .tab-nav button { padding: 10px 20px; border: none; background: transparent; font-size: 14px; font-weight: 500; color: #6b7280; cursor: pointer; border-radius: 6px 6px 0 0; position: relative; }
        .tab-nav button:hover { background: #f3f4f6; color: #1f2933; }
        .tab-nav button.active { color: #2563eb; background: #eff6ff; }
        .tab-nav button.active::after { content: ""; position: absolute; bottom: -1px; left: 0; right: 0; height: 2px; background: #2563eb; }
        .tab-badge { background: #ef4444; color: white; font-size: 10px; padding: 2px 6px; border-radius: 999px; margin-left: 8px; }

        .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
        .card-header h2 { margin: 0; font-size: 18px; font-weight: 600; color: #1f2933; }

        .filter-group { display: flex; gap: 12px; align-items: center; }
        .filter-select { padding: 8px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 13px; background: white; }

        .summary-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 24px; }
        .summary-card { background: white; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; text-align: center; }
        .summary-card.pending { border-left: 4px solid #3b82f6; }
        .summary-card.approved { border-left: 4px solid #22c55e; }
        .summary-card.paid { border-left: 4px solid #8b5cf6; }
        .summary-value { display: block; font-size: 28px; font-weight: 700; color: #1f2933; }
        .summary-label { display: block; font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; margin-top: 4px; }

        .btn-primary { background: #2563eb; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500; transition: background 0.15s; }
        .btn-primary:hover:not(:disabled) { background: #1d4ed8; }
        .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .btn-secondary { background: #f3f4f6; color: #374151; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500; }
        .btn-secondary:hover { background: #e5e7eb; }
        .btn-success { background: #22c55e; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500; }
        .btn-success:hover { background: #16a34a; }
        .btn-danger { background: #ef4444; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500; }
        .btn-danger:hover { background: #dc2626; }
        .btn-icon { background: none; border: none; cursor: pointer; font-size: 16px; padding: 6px; border-radius: 4px; }
        .btn-icon:hover { background: #f3f4f6; }
        .btn-submit:hover { background: #dbeafe; }
        .btn-approve:hover { background: #dcfce7; }
        .btn-reject:hover { background: #fee2e2; }
        .btn-pay:hover { background: #f3e8ff; }

        .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; }
        .form-card { margin-bottom: 24px; }
        .form-card h3 { margin: 0 0 16px; font-size: 16px; font-weight: 600; color: #1f2933; }

        .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
        .form-group { margin-bottom: 16px; }
        .form-group label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 500; color: #374151; }
        .required { color: #ef4444; }
        .form-group input, .form-group select, .form-group textarea {
          width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 14px; color: #111827; background: #fff; transition: border-color 0.15s, box-shadow 0.15s; box-sizing: border-box;
        }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
          outline: none; border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }
        .form-group input:disabled, .form-group select:disabled, .form-group textarea:disabled { background: #f9fafb; color: #9ca3af; }
        .error-text { display: block; margin-top: 4px; font-size: 12px; color: #ef4444; }
        .form-actions { margin-top: 8px; display: flex; gap: 12px; justify-content: flex-end; }

        .table-card h2 { margin: 0 0 16px; font-size: 18px; font-weight: 600; color: #1f2933; }
        .table-wrapper { overflow-x: auto; }
        table { width: 100%; border-collapse: collapse; font-size: 13px; }
        th, td { padding: 10px 12px; text-align: left; border-bottom: 1px solid #f1f5f9; }
        th { color: #64748b; font-weight: 600; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; background: #fafafa; }
        tr:hover td { background: #fafafa; }
        code { background: #f1f5f9; padding: 2px 6px; border-radius: 4px; font-family: monospace; font-size: 12px; }
        .badge { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 600; text-transform: uppercase; }
        .badge-asset { background: #dbeafe; color: #1e40af; }
        .badge-liability { background: #fce7f3; color: #9d174d; }
        .badge-equity { background: #fef3c7; color: #92400e; }
        .badge-revenue { background: #dcfce7; color: #166534; }
        .badge-expense { background: #fee2e2; color: #991b1b; }
        .badge-active { background: #dcfce7; color: #166534; }
        .badge-inactive { background: #f3f4f6; color: #6b7280; }

        .status-badge { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; text-transform: capitalize; }

        .action-buttons { display: flex; gap: 4px; }

        .empty-state { text-align: center; color: #94a3b8; padding: 40px 20px; font-style: italic; }

        .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px; }
        .modal { background: white; border-radius: 12px; padding: 24px; width: 100%; max-width: 560px; max-height: 90vh; overflow-y: auto; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.1), 0 10px 10px -5px rgba(0,0,0,0.04); }
        .modal-large { max-width: 800px; }
        .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 16px; border-bottom: 1px solid #e5e7eb; }
        .modal-header h3 { margin: 0; font-size: 18px; font-weight: 600; color: #1f2933; }
        .modal-close { background: none; border: none; font-size: 24px; cursor: pointer; color: #9ca3af; line-height: 1; padding: 0; }
        .modal-close:hover { color: #1f2933; }
        .modal-body { padding-top: 8px; }

        .claim-detail-header { margin-bottom: 24px; }
        .claim-info { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; }
        .claim-info-row { display: flex; flex-direction: column; gap: 4px; }
        .claim-info-row .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; font-weight: 500; }
        .claim-info-row .amount { font-size: 16px; font-weight: 600; color: #1f2933; }
        .claim-info-row.rejection { grid-column: 1 / -1; }
        .rejection-text { color: #ef4444; font-size: 13px; }

        .add-line-form { margin-top: 24px; padding: 20px; background: #fafafa; border-radius: 8px; border: 1px solid #e5e7eb; }
        .add-line-form h4 { margin: 0 0 16px; font-size: 14px; font-weight: 600; color: #1f2933; }

        .claim-actions { display: flex; gap: 12px; justify-content: flex-end; padding-top: 16px; border-top: 1px solid #e5e7eb; margin-top: 24px; }

        .error-card { max-width: 480px; margin: 80px auto; background: #fff; border: 1px solid #fecaca; border-radius: 12px; padding: 32px; text-align: center; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
        .error-icon { font-size: 36px; margin-bottom: 12px; }
        .error-card h3 { margin: 0 0 8px; color: #991b1b; font-size: 18px; }
        .error-card p { margin: 0 0 20px; color: #64748b; font-size: 14px; }
        .error-card button { background: #2563eb; color: #fff; border: none; padding: 10px 20px; border-radius: 6px; cursor: pointer; font-size: 14px; font-weight: 500; }
        .error-card button:hover { background: #1d4ed8; }
      `}</style>
    </>
  );
}