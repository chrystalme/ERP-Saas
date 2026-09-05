"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { hrApi, Department, CreateDepartmentDto } from "@/lib/api";

export default function DepartmentsPage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateDepartmentDto>({ name: "", code: "" });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadDepartments = async () => {
    setLoading(true);
    try {
      const res = await hrApi.listDepartments();
      setDepartments(res.data || []);
    } catch {
      error("Failed to load departments");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDepartments();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      error("Department name is required");
      return;
    }
    setSubmitting(true);
    try {
      await hrApi.createDepartment(form);
      success("Department registered!");
      setModalOpen(false);
      setForm({ name: "", code: "" });
      loadDepartments();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create department");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<Department>[] = [
    {
      header: "Department Name",
      accessor: (r) => <span style={{ fontWeight: 600 }}>{r.name}</span>,
      sortable: true,
    },
    {
      header: "Status",
      accessor: () => <span style={{ color: "#059669", fontSize: 12, fontWeight: 600 }}>● Active</span>,
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Departments…" />;

  return (
    <div className="dept-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Departments & Business Units</h1>
          <p className="page-desc">Organizational hierarchy and cost center divisions</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Add Department
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Departments"
          value={departments.length}
          color="blue"
          icon="🏢"
        />
      </div>

      <DataTable
        columns={columns}
        data={departments}
        searchPlaceholder="Search departments..."
        pageSize={10}
        emptyMessage="No departments found."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Department">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Department Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Research & Development, Customer Success"
            required
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving…" : "Save Department"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .dept-container {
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

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }
      `}</style>
    </div>
  );
}
