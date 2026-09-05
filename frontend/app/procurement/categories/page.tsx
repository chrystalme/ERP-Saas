"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { procurementApi, SupplierCategory, CreateSupplierCategoryDto } from "@/lib/api";

export default function SupplierCategoriesPage() {
  const [categories, setCategories] = useState<SupplierCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateSupplierCategoryDto>({ name: "" });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await procurementApi.listSupplierCategories();
      setCategories(res.data || []);
    } catch {
      error("Failed to load supplier categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      error("Category name is required");
      return;
    }
    setSubmitting(true);
    try {
      await procurementApi.createSupplierCategory(form);
      success("Supplier category created!");
      setModalOpen(false);
      setForm({ name: "" });
      loadCategories();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create category");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<SupplierCategory>[] = [
    {
      header: "Category Name",
      accessor: (r) => <span style={{ fontWeight: 600 }}>{r.name}</span>,
      sortable: true,
    },
    {
      header: "Parent Category",
      accessor: (r) => r.parentCategoryName || "—",
      sortable: true,
    },
    {
      header: "Status",
      accessor: () => <span style={{ color: "#059669", fontSize: 12, fontWeight: 600 }}>● Active</span>,
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Supplier Categories…" />;

  return (
    <div className="cat-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Supplier Categories</h1>
          <p className="page-desc">Taxonomy and classification for spend analysis</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Add Category
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Procurement Categories"
          value={categories.length}
          color="blue"
          icon="🏷️"
        />
      </div>

      <DataTable
        columns={columns}
        data={categories}
        searchPlaceholder="Search categories..."
        pageSize={10}
        emptyMessage="No categories created yet."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Add Supplier Category">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Category Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Raw Materials, IT Hardware, Office Logistics"
            required
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving…" : "Save Category"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .cat-container {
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
