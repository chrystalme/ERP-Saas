"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import LoadingSpinner from "@/components/LoadingSpinner";
import { api, hrApi, Employee, CreateEmployeeDto, Department, CreateDepartmentDto, LeaveRequest, CreateLeaveRequestDto } from "@/lib/api";

export default function HrPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"employees" | "departments" | "leave-requests">("employees");
  const [showEmployeeForm, setShowEmployeeForm] = useState(false);
  const [showDepartmentForm, setShowDepartmentForm] = useState(false);
  const [showLeaveForm, setShowLeaveForm] = useState(false);
  const [employeeFormData, setEmployeeFormData] = useState<CreateEmployeeDto>({
    employeeNumber: "",
    fullName: "",
    email: "",
    phone: "",
    departmentId: undefined,
    position: "",
    hireDate: new Date().toISOString().split("T")[0],
    monthlySalary: 0,
    currencyCode: "USD",
  });
  const [departmentFormData, setDepartmentFormData] = useState<CreateDepartmentDto>({
    name: "",
    code: "",
    parentDepartmentId: undefined,
  });
  const [leaveFormData, setLeaveFormData] = useState<CreateLeaveRequestDto>({
    employeeId: "",
    leaveType: "Annual",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    reason: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [employeesRes, departmentsRes, leavesRes] = await Promise.all([
        hrApi.listEmployees(),
        hrApi.listDepartments(),
        hrApi.listLeaveRequests(),
      ]);
      setEmployees(employeesRes.data);
      setDepartments(departmentsRes.data);
      setLeaveRequests(leavesRes.data);
    } catch (e: any) {
      if (e.response?.status === 401) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return;
      }
      setError(e.response?.data?.error || "Failed to load HR data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== "undefined" && !localStorage.getItem("erp_token")) {
      window.location.href = "/login";
      return;
    }
    loadData();
  }, []);

  const validateEmployeeForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!employeeFormData.employeeNumber.trim()) errors.employeeNumber = "Employee number is required";
    if (!employeeFormData.fullName.trim()) errors.fullName = "Full name is required";
    if (employeeFormData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employeeFormData.email)) {
      errors.email = "Invalid email format";
    }
    if (!employeeFormData.hireDate) errors.hireDate = "Hire date is required";
    if (employeeFormData.monthlySalary < 0) errors.monthlySalary = "Salary cannot be negative";
    if (!employeeFormData.currencyCode.trim()) errors.currencyCode = "Currency is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateDepartmentForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!departmentFormData.name.trim()) errors.name = "Name is required";
    if (!departmentFormData.code.trim()) errors.code = "Code is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateLeaveForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!leaveFormData.employeeId) errors.employeeId = "Employee is required";
    if (!leaveFormData.startDate) errors.startDate = "Start date is required";
    if (!leaveFormData.endDate) errors.endDate = "End date is required";
    if (leaveFormData.startDate && leaveFormData.endDate && leaveFormData.startDate > leaveFormData.endDate) {
      errors.endDate = "End date must be after start date";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateEmployeeForm()) return;
    setSubmitting(true);
    try {
      await hrApi.createEmployee(employeeFormData);
      setEmployeeFormData({
        employeeNumber: "",
        fullName: "",
        email: "",
        phone: "",
        departmentId: undefined,
        position: "",
        hireDate: new Date().toISOString().split("T")[0],
        monthlySalary: 0,
        currencyCode: "USD",
      });
      setShowEmployeeForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create employee. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDepartmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateDepartmentForm()) return;
    setSubmitting(true);
    try {
      await hrApi.createDepartment(departmentFormData);
      setDepartmentFormData({ name: "", code: "", parentDepartmentId: undefined });
      setShowDepartmentForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create department. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateLeaveForm()) return;
    setSubmitting(true);
    try {
      await hrApi.createLeaveRequest(leaveFormData);
      setLeaveFormData({
        employeeId: "",
        leaveType: "Annual",
        startDate: new Date().toISOString().split("T")[0],
        endDate: new Date().toISOString().split("T")[0],
        reason: "",
      });
      setShowLeaveForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create leave request. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (activeTab === "employees") {
      // Handle numeric fields
      if (name === "monthlySalary") {
        setEmployeeFormData(prev => ({ ...prev, [name]: Number(value) }));
      } else {
        setEmployeeFormData(prev => ({ ...prev, [name]: value }));
      }
    } else if (activeTab === "departments") {
      setDepartmentFormData(prev => ({ ...prev, [name]: value }));
    } else {
      setLeaveFormData(prev => ({ ...prev, [name]: value }));
    }
    if (formErrors[name]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const leaveTypeBadge = (type: string) => {
    switch (type) {
      case "Annual": return "badge-annual";
      case "Sick": return "badge-sick";
      case "Unpaid": return "badge-unpaid";
      default: return "badge-other";
    }
  };

  const leaveStatusBadge = (status: string) => {
    switch (status) {
      case "Approved": return "badge-approved";
      case "Rejected": return "badge-rejected";
      default: return "badge-pending";
    }
  };

  if (loading) return <LoadingSpinner label="Loading HR data…" />;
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
      <Nav />
      <div className="container">
        <div className="page-header">
          <h1>Human Resources</h1>
          <div className="header-actions">
            <button className={activeTab === "employees" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("employees")}>
              Employees
            </button>
            <button className={activeTab === "departments" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("departments")}>
              Departments
            </button>
            <button className={activeTab === "leave-requests" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("leave-requests")}>
              Leave Requests
            </button>
            {activeTab === "employees" && (
              <button className="btn-primary" onClick={() => setShowEmployeeForm(!showEmployeeForm)}>
                {showEmployeeForm ? "Cancel" : "Add Employee"}
              </button>
            )}
            {activeTab === "departments" && (
              <button className="btn-primary" onClick={() => setShowDepartmentForm(!showDepartmentForm)}>
                {showDepartmentForm ? "Cancel" : "Add Department"}
              </button>
            )}
            {activeTab === "leave-requests" && (
              <button className="btn-primary" onClick={() => setShowLeaveForm(!showLeaveForm)}>
                {showLeaveForm ? "Cancel" : "Request Leave"}
              </button>
            )}
          </div>
        </div>

        {activeTab === "employees" && showEmployeeForm && (
          <div className="card form-card">
            <h2>Create Employee</h2>
            <form onSubmit={handleEmployeeSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="employeeNumber">Employee # <span className="required">*</span></label>
                  <input
                    id="employeeNumber"
                    name="employeeNumber"
                    type="text"
                    placeholder="e.g., EMP-001"
                    value={employeeFormData.employeeNumber}
                    onChange={handleChange}
                    autoFocus
                    disabled={submitting}
                  />
                  {formErrors.employeeNumber && <span className="error-text">{formErrors.employeeNumber}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="fullName">Full Name <span className="required">*</span></label>
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    placeholder="John Doe"
                    value={employeeFormData.fullName}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.fullName && <span className="error-text">{formErrors.fullName}</span>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    placeholder="john.doe@company.com"
                    value={employeeFormData.email}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.email && <span className="error-text">{formErrors.email}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="phone">Phone</label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    value={employeeFormData.phone}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="departmentId">Department</label>
                  <select
                    id="departmentId"
                    name="departmentId"
                    value={employeeFormData.departmentId || ""}
                    onChange={handleChange}
                    disabled={submitting}
                  >
                    <option value="">— Select Department —</option>
                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label htmlFor="position">Position</label>
                  <input
                    id="position"
                    name="position"
                    type="text"
                    placeholder="e.g., Software Engineer"
                    value={employeeFormData.position}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="hireDate">Hire Date <span className="required">*</span></label>
                  <input
                    id="hireDate"
                    name="hireDate"
                    type="date"
                    value={employeeFormData.hireDate}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.hireDate && <span className="error-text">{formErrors.hireDate}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="monthlySalary">Monthly Salary <span className="required">*</span></label>
                  <input
                    id="monthlySalary"
                    name="monthlySalary"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={employeeFormData.monthlySalary}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.monthlySalary && <span className="error-text">{formErrors.monthlySalary}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="currencyCode">Currency <span className="required">*</span></label>
                  <input
                    id="currencyCode"
                    name="currencyCode"
                    type="text"
                    placeholder="ISO 4217 (USD, EUR, GBP)"
                    value={employeeFormData.currencyCode}
                    onChange={handleChange}
                    disabled={submitting}
                    maxLength={3}
                  />
                  {formErrors.currencyCode && <span className="error-text">{formErrors.currencyCode}</span>}
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Employee"}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "departments" && showDepartmentForm && (
          <div className="card form-card">
            <h2>Create Department</h2>
            <form onSubmit={handleDepartmentSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Name <span className="required">*</span></label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="e.g., Engineering"
                    value={departmentFormData.name}
                    onChange={handleChange}
                    autoFocus
                    disabled={submitting}
                  />
                  {formErrors.name && <span className="error-text">{formErrors.name}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="code">Code <span className="required">*</span></label>
                  <input
                    id="code"
                    name="code"
                    type="text"
                    placeholder="e.g., ENG"
                    value={departmentFormData.code}
                    onChange={handleChange}
                    disabled={submitting}
                    maxLength={10}
                  />
                  {formErrors.code && <span className="error-text">{formErrors.code}</span>}
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="parentDepartmentId">Parent Department</label>
                <select
                  id="parentDepartmentId"
                  name="parentDepartmentId"
                  value={departmentFormData.parentDepartmentId || ""}
                  onChange={handleChange}
                  disabled={submitting}
                >
                  <option value="">— None (Top Level) —</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Department"}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "leave-requests" && showLeaveForm && (
          <div className="card form-card">
            <h2>Request Leave</h2>
            <form onSubmit={handleLeaveSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="employeeId">Employee <span className="required">*</span></label>
                  <select
                    id="employeeId"
                    name="employeeId"
                    value={leaveFormData.employeeId}
                    onChange={handleChange}
                    disabled={submitting}
                  >
                    <option value="">— Select Employee —</option>
                    {employees.map(e => <option key={e.id} value={e.id}>{e.employeeNumber} - {e.fullName}</option>)}
                  </select>
                  {formErrors.employeeId && <span className="error-text">{formErrors.employeeId}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="leaveType">Leave Type <span className="required">*</span></label>
                  <select
                    id="leaveType"
                    name="leaveType"
                    value={leaveFormData.leaveType}
                    onChange={handleChange}
                    disabled={submitting}
                  >
                    <option value="Annual">Annual Leave</option>
                    <option value="Sick">Sick Leave</option>
                    <option value="Unpaid">Unpaid Leave</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="startDate">Start Date <span className="required">*</span></label>
                  <input
                    id="startDate"
                    name="startDate"
                    type="date"
                    value={leaveFormData.startDate}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.startDate && <span className="error-text">{formErrors.startDate}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="endDate">End Date <span className="required">*</span></label>
                  <input
                    id="endDate"
                    name="endDate"
                    type="date"
                    value={leaveFormData.endDate}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.endDate && <span className="error-text">{formErrors.endDate}</span>}
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="reason">Reason</label>
                <textarea
                  id="reason"
                  name="reason"
                  rows={3}
                  placeholder="Optional reason for leave"
                  value={leaveFormData.reason}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Submitting…" : "Submit Request"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="card table-card">
          <h2>
            {activeTab === "employees" ? "Employees" : activeTab === "departments" ? "Departments" : "Leave Requests"}
          </h2>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  {activeTab === "employees" && (
                    <>
                      <th>Employee #</th>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Department</th>
                      <th>Position</th>
                      <th>Hire Date</th>
                      <th>Salary</th>
                      <th>Status</th>
                    </>
                  )}
                  {activeTab === "departments" && (
                    <>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Parent</th>
                      <th>Status</th>
                    </>
                  )}
                  {activeTab === "leave-requests" && (
                    <>
                      <th>Employee</th>
                      <th>Type</th>
                      <th>Start</th>
                      <th>End</th>
                      <th>Days</th>
                      <th>Status</th>
                      <th>Reason</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {activeTab === "employees" ? (
                  employees.length === 0 ? (
                    <tr><td colSpan={8} className="empty-state">No employees found. Create your first employee.</td></tr>
                  ) : (
                    employees.map((e) => (
                      <tr key={e.id}>
                        <td><code>{e.employeeNumber}</code></td>
                        <td><strong>{e.fullName}</strong></td>
                        <td>{e.email || "—"}</td>
                        <td>{e.departmentName || "—"}</td>
                        <td>{e.position || "—"}</td>
                        <td>{new Date(e.hireDate).toLocaleDateString()}</td>
                        <td className="amount-col">{e.currencyCode} {e.monthlySalary.toLocaleString()}</td>
                        <td><span className={e.isActive ? "badge badge-active" : "badge badge-inactive"}>
                          {e.isActive ? "Active" : "Inactive"}
                        </span></td>
                      </tr>
                    ))
                  )
                ) : activeTab === "departments" ? (
                  departments.length === 0 ? (
                    <tr><td colSpan={4} className="empty-state">No departments found. Create your first department.</td></tr>
                  ) : (
                    departments.map((d) => (
                      <tr key={d.id}>
                        <td><code>{d.code}</code></td>
                        <td><strong>{d.name}</strong></td>
                        <td>{d.parentDepartmentName || "—"}</td>
                        <td><span className={d.isActive ? "badge badge-active" : "badge badge-inactive"}>
                          {d.isActive ? "Active" : "Inactive"}
                        </span></td>
                      </tr>
                    ))
                  )
                ) : (
                  leaveRequests.length === 0 ? (
                    <tr><td colSpan={7} className="empty-state">No leave requests found. Submit your first request.</td></tr>
                  ) : (
                    leaveRequests.map((l) => (
                      <tr key={l.id}>
                        <td>{l.employeeName}</td>
                        <td><span className={`badge ${leaveTypeBadge(l.leaveType)}`}>{l.leaveType}</span></td>
                        <td>{new Date(l.startDate).toLocaleDateString()}</td>
                        <td>{new Date(l.endDate).toLocaleDateString()}</td>
                        <td>{l.daysRequested}</td>
                        <td><span className={`badge ${leaveStatusBadge(l.status)}`}>{l.status}</span></td>
                        <td>{l.reason || "—"}</td>
                      </tr>
                    ))
                  )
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
        .header-actions { display: flex; gap: 8px; align-items: center; }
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
        .btn-secondary {
          background: #fff;
          color: #374151;
          border: 1px solid #d1d5db;
          padding: 10px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          transition: all 0.15s;
        }
        .btn-secondary:hover { background: #f9fafb; border-color: #9ca3af; }
        .btn-secondary.active { background: #2563eb; color: #fff; border-color: #2563eb; }
        .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
        .form-card { margin-bottom: 24px; }
        .form-card h2 { margin: 0 0 16px; font-size: 18px; font-weight: 600; color: #1f2933; }
        .form-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 16px; }
        .form-group { margin-bottom: 16px; }
        .form-group label { display: block; margin-bottom: 6px; font-size: 13px; font-weight: 500; color: #374151; }
        .required { color: #ef4444; }
        .form-group input, .form-group select, .form-group textarea {
          width: 100%;
          padding: 10px 12px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 14px;
          color: #111827;
          background: #fff;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .form-group input:focus, .form-group select:focus, .form-group textarea:focus {
          outline: none;
          border-color: #2563eb;
          box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
        }
        .form-group input:disabled, .form-group select:disabled, .form-group textarea:disabled { background: #f9fafb; color: #9ca3af; }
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
        .badge-active { background: #dcfce7; color: #166534; }
        .badge-inactive { background: #f3f4f6; color: #6b7280; }
        .badge-annual { background: #dbeafe; color: #1e40af; }
        .badge-sick { background: #fce7f3; color: #9d174d; }
        .badge-unpaid { background: #fef3c7; color: #92400e; }
        .badge-other { background: #f3f4f6; color: #374151; }
        .badge-approved { background: #dcfce7; color: #166534; }
        .badge-rejected { background: #fee2e2; color: #991b1b; }
        .badge-pending { background: #e0e7ff; color: #3730a3; }
        .empty-state { text-align: center; color: #94a3b8; padding: 40px 20px; font-style: italic; }
        .amount-col { font-family: monospace; font-weight: 600; color: #059669; }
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