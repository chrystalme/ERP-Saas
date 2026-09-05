"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { inventoryApi, Warehouse, CreateWarehouseDto } from "@/lib/api";

export default function WarehousesPage() {
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateWarehouseDto>({
    code: "",
    name: "",
    address: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadWarehouses = async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.listWarehouses();
      setWarehouses(res.data || []);
    } catch {
      error("Failed to load warehouses list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWarehouses();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      error("Warehouse Code and Name are required");
      return;
    }
    setSubmitting(true);
    try {
      await inventoryApi.createWarehouse(form);
      success("Warehouse created successfully!");
      setModalOpen(false);
      setForm({ code: "", name: "", address: "" });
      loadWarehouses();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create warehouse");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<Warehouse>[] = [
    {
      header: "Code",
      accessor: (r) => <span className="code-badge">{r.code}</span>,
      sortable: true,
    },
    {
      header: "Warehouse Name",
      accessor: (r) => <span className="wh-name">{r.name}</span>,
      sortable: true,
    },
    {
      header: "Location / Address",
      accessor: (r) => r.address || "—",
      sortable: true,
    },
    {
      header: "Status",
      accessor: () => <span className="status-active">● Active</span>,
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Warehouses Directory…" />;

  return (
    <div className="warehouses-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Warehouse Network</h1>
          <p className="page-desc">Distribution centers, fulfillment hubs, and regional sites</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Add Warehouse
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Active Warehouses"
          value={warehouses.length}
          subtitle="All storage locations"
          color="blue"
          icon="🏭"
        />
        <StatCard
          title="Network Status"
          value="Operational"
          subtitle="Multi-location inventory enabled"
          color="green"
          icon="🌐"
        />
      </div>

      <DataTable
        columns={columns}
        data={warehouses}
        searchPlaceholder="Search warehouses by code, name or address..."
        pageSize={10}
        emptyMessage="No warehouses found."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Register New Warehouse">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Warehouse Code"
            name="code"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="e.g. WH-NORTH"
            required
          />
          <FormField
            label="Warehouse Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Chicago Central Logistics Hub"
            required
          />
          <FormField
            label="Physical Address / Location"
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
              {submitting ? "Saving..." : "Save Warehouse"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .warehouses-container {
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

        .code-badge {
          font-family: monospace;
          background: #f3f4f6;
          color: #1f2937;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
        }

        .wh-name {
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
          .warehouses-container {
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
