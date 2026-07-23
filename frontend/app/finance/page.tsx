"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import LoadingSpinner from "@/components/LoadingSpinner";
import { api, financeApi, Account, CreateAccountDto } from "@/lib/api";

export default function FinancePage() {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<CreateAccountDto>({
    code: "",
    name: "",
    type: "Asset",
    currencyCode: "USD",
    parentAccountId: undefined,
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadAccounts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await financeApi.listAccounts();
      setAccounts(res.data);
    } catch (e: any) {
      if (e.response?.status === 401) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return;
      }
      setError(e.response?.data?.error || "Failed to load accounts. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("erp_token")) {
      window.location.href = "/login";
      return;
    }
    loadAccounts();
  }, []);

  const validateForm = (): boolean => {
    const errors: Partial<CreateAccountDto> = {};
    if (!formData.code.trim()) errors.code = "Code is required";
    if (!formData.name.trim()) errors.name = "Name is required";
    if (!["Asset", "Liability", "Equity", "Revenue", "Expense"].includes(formData.type)) {
      errors.type = "Invalid account type";
    }
    if (!formData.currencyCode.trim()) errors.currencyCode = "Currency is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;
    setSubmitting(true);
    try {
      await financeApi.createAccount(formData);
      setFormData({ code: "", name: "", type: "Asset", currencyCode: "USD", parentAccountId: undefined });
      setShowForm(false);
      await loadAccounts();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create account. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (formErrors[name]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  if (loading) return <LoadingSpinner label="Loading finance data…" />;
  if (error) return (
    <div className="container">
      <div className="error-card">
        <div className="error-icon">⚠️</div>
        <h3>Failed to load</h3>
        <p>{error}</p>
        <button onClick={loadAccounts}>Retry</button>
      </div>
    </div>
  );

  return (
    <>
      <Nav />
      <div className="container">
        <div className="page-header">
          <h1>Finance</h1>
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? "Cancel" : "Add Account"}
          </button>
        </div>

        {showForm && (
          <div className="card form-card">
            <h2>Create Account</h2>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label htmlFor="code">Code <span className="required">*</span></label>
                <input
                  id="code"
                  name="code"
                  type="text"
                  placeholder="e.g., 1000"
                  value={formData.code}
                  onChange={handleChange}
                  autoFocus
                  disabled={submitting}
                />
                {formErrors.code && <span className="error-text">{formErrors.code}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="name">Name <span className="required">*</span></label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="e.g., Cash - Operating Account"
                  value={formData.name}
                  onChange={handleChange}
                  disabled={submitting}
                />
                {formErrors.name && <span className="error-text">{formErrors.name}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="type">Type <span className="required">*</span></label>
                <select
                  id="type"
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  disabled={submitting}
                >
                  <option value="Asset">Asset</option>
                  <option value="Liability">Liability</option>
                  <option value="Equity">Equity</option>
                  <option value="Revenue">Revenue</option>
                  <option value="Expense">Expense</option>
                </select>
                {formErrors.type && <span className="error-text">{formErrors.type}</span>}
              </div>
              <div className="form-group">
                <label htmlFor="currencyCode">Currency <span className="required">*</span></label>
                <input
                  id="currencyCode"
                  name="currencyCode"
                  type="text"
                  placeholder="ISO 4217 code (e.g., USD, EUR, GBP)"
                  value={formData.currencyCode}
                  onChange={handleChange}
                  disabled={submitting}
                  maxLength={3}
                />
                {formErrors.currencyCode && <span className="error-text">{formErrors.currencyCode}</span>}
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Account"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="card table-card">
          <h2>Chart of Accounts</h2>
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
                  <tr>
                    <td colSpan={5} className="empty-state">No accounts found. Create your first account.</td>
                  </tr>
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
      </div>
      <style jsx>{`
        .container { max-width: 1400px; margin: 0 auto; padding: 0 24px 32px; }
        .page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
        .page-header h1 { margin: 0; font-size: 28px; font-weight: 700; color: #1f2933; }
        .btn-primary {
          background: #2563eb;
          color: #fff;
          border: none;
          padding: 10px 20px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          transition: background 0.15s;
        }
        .btn-primary:hover:not(:disabled) { background: #1d4ed8; }
        .btn-primary:disabled { opacity: 0.6; cursor: not-allowed; }
        .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
        .form-card { margin-bottom: 24px; }
        .form-card h2 { margin: 0 0 16px; font-size: 18px; font-weight: 600; color: #1f2933; }
        .form-group { margin-bottom: 16px; }
        .form-group label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 500; color: #374151; }
        .required { color: #ef4444; }
        .form-group input, .form-group select {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 14px;
          color: #111827;
          background: #fff;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .form-group input:focus, .form-group select:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }
        .form-group input:disabled { background: #f9fafb; color: #9ca3af; }
        .error-text { display: block; margin-top: 4px; font-size: 12px; color: #ef4444; }
        .form-actions { margin-top: 8px; }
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
        .empty-state { text-align: center; color: #94a3b8; padding: 40px 20px; font-style: italic; }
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