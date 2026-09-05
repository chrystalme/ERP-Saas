"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { hrApi, Employee, Department, CreateEmployeeDto } from "@/lib/api";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateEmployeeDto>({
    employeeNumber: "",
    fullName: "",
    departmentId: "",
    monthlySalary: 4500,
    hireDate: new Date().toISOString().split("T")[0],
    currencyCode: "USD",
  });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes] = await Promise.all([
        hrApi.listEmployees(),
        hrApi.listDepartments(),
      ]);
      setEmployees(empRes.data || []);
      setDepartments(deptRes.data || []);
    } catch {
      error("Failed to load employee directory");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.employeeNumber || !form.fullName) {
      error("Employee number and full name are required");
      return;
    }
    setSubmitting(true);
    try {
      await hrApi.createEmployee(form);
      success("Employee added to personnel register!");
      setModalOpen(false);
      setForm({
        employeeNumber: "",
        fullName: "",
        departmentId: "",
        monthlySalary: 4500,
        hireDate: new Date().toISOString().split("T")[0],
        currencyCode: "USD",
      });
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create employee");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<Employee>[] = [
    {
      header: "Employee ID",
      accessor: (r) => <span className="emp-badge">{r.employeeNumber}</span>,
      sortable: true,
    },
    {
      header: "Full Name",
      accessor: (r) => <span className="emp-name">{r.fullName}</span>,
      sortable: true,
    },
    {
      header: "Department",
      accessor: (r) => {
        const dept = departments.find((d) => d.id === r.departmentId);
        return dept ? dept.name : "Unassigned";
      },
      sortable: true,
    },
    {
      header: "Monthly Salary",
      accessor: (r) => `$${Number(r.monthlySalary || 0).toLocaleString()}`,
      sortable: true,
    },
    {
      header: "Hire Date",
      accessor: (r) => new Date(r.hireDate).toLocaleDateString(),
      sortable: true,
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Personnel Directory…" />;

  return (
    <div className="emp-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Employees Directory</h1>
          <p className="page-desc">Organization workforce, department allocations, and compensation records</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Onboard Employee
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Headcount"
          value={employees.length}
          subtitle="Active personnel"
          color="blue"
          icon="👥"
        />
        <StatCard
          title="Average Monthly Salary"
          value={`$${Math.round(
            employees.reduce((acc, e) => acc + (e.monthlySalary || 0), 0) / (employees.length || 1)
          ).toLocaleString()}`}
          subtitle="Compensation baseline"
          color="green"
          icon="💵"
        />
        <StatCard
          title="Department Count"
          value={departments.length}
          subtitle="Operational units"
          color="purple"
          icon="🏢"
        />
      </div>

      <DataTable
        columns={columns}
        data={employees}
        searchPlaceholder="Search employees by name, ID or department..."
        pageSize={15}
        emptyMessage="No employees found."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Onboard New Employee">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Employee Number"
            name="employeeNumber"
            value={form.employeeNumber}
            onChange={(e) => setForm({ ...form, employeeNumber: e.target.value })}
            placeholder="e.g. EMP-0101"
            required
          />
          <FormField
            label="Full Name"
            name="fullName"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            placeholder="e.g. Johnathan Doe"
            required
          />
          <FormField
            label="Department Assignment"
            name="departmentId"
            type="select"
            value={form.departmentId}
            onChange={(e) => setForm({ ...form, departmentId: e.target.value })}
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
            placeholder="Select department..."
          />
          <FormField
            label="Monthly Salary ($)"
            name="monthlySalary"
            type="number"
            value={form.monthlySalary}
            onChange={(e) => setForm({ ...form, monthlySalary: Number(e.target.value) })}
            required
          />
          <FormField
            label="Hire Date"
            name="hireDate"
            type="date"
            value={form.hireDate}
            onChange={(e) => setForm({ ...form, hireDate: e.target.value })}
            required
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving…" : "Save Employee"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .emp-container {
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

        .emp-badge {
          font-family: monospace;
          background: #f3f4f6;
          color: #2563eb;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 600;
          font-size: 12px;
        }

        .emp-name {
          font-weight: 600;
          color: #111827;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .emp-container {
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
