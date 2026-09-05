"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { procurementApi, Supplier, CreateSupplierDto } from "@/lib/api";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateSupplierDto>({
    name: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadSuppliers = async () => {
    setLoading(true);
    try {
      const res = await procurementApi.listSuppliers();
      setSuppliers(res.data || []);
    } catch {
      error("Failed to load suppliers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSuppliers();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      error("Supplier Name is required");
      return;
    }
    setSubmitting(true);
    try {
      await procurementApi.createSupplier(form);
      success("Supplier registered successfully!");
      setModalOpen(false);
      setForm({ name: "", contactEmail: "", contactPhone: "", address: "" });
      loadSuppliers();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create supplier");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<Supplier>[] = [
    {
      header: "Supplier Name",
      accessor: (r) => <span className="supp-name">{r.name}</span>,
      sortable: true,
    },
    {
      header: "Contact Email",
      accessor: (r) => r.contactEmail || "—",
      sortable: true,
    },
    {
      header: "Phone",
      accessor: (r) => r.contactPhone || "—",
    },
    {
      header: "Address / HQ",
      accessor: (r) => r.address || "—",
    },
    {
      header: "Status",
      accessor: () => <span className="status-active">● Active Vendor</span>,
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Approved Suppliers…" />;

  return (
    <div className="suppliers-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Vendor & Supplier Directory</h1>
          <p className="page-desc">Approved vendor roster, supplier contacts, and contracting profiles</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Register Vendor
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Active Suppliers"
          value={suppliers.length}
          subtitle="Contracted vendors"
          color="blue"
          icon="🤝"
        />
        <StatCard
          title="Vendor Quality Score"
          value="98.4%"
          subtitle="On-time fulfillment"
          color="green"
          icon="⭐"
        />
      </div>

      <DataTable
        columns={columns}
        data={suppliers}
        searchPlaceholder="Search vendors by name, email, or city..."
        pageSize={15}
        emptyMessage="No suppliers found."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Onboard Supplier Profile">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Supplier / Company Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Precision Components Inc"
            required
          />
          <FormField
            label="Contact Email"
            name="contactEmail"
            type="email"
            value={form.contactEmail}
            onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            placeholder="orders@supplier.com"
          />
          <FormField
            label="Contact Phone"
            name="contactPhone"
            value={form.contactPhone}
            onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            placeholder="+1 (555) 019-2834"
          />
          <FormField
            label="Address / Billing Location"
            name="address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            placeholder="City, State / ZIP"
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Save Vendor"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .suppliers-container {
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

        .supp-name {
          font-weight: 600;
          color: #111827;
        }

        .status-active {
          color: #059669;
          font-size: 12px;
          font-weight: 600;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .suppliers-container {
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
