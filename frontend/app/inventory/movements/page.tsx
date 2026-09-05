"use client";

import React, { useState, useEffect, useMemo } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatusBadge } from "@/components/StatusBadge";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import {
  inventoryApi,
  StockMovement,
  Product,
  Warehouse,
} from "@/lib/api";

export default function StockMovementsPage() {
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);

  // Adjust Form State
  const [adjustForm, setAdjustForm] = useState({
    productId: "",
    warehouseId: "",
    delta: 0,
    reference: "",
  });

  // Transfer Form State
  const [transferForm, setTransferForm] = useState({
    productId: "",
    fromWarehouseId: "",
    toWarehouseId: "",
    quantity: 1,
    reference: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [movRes, prodRes, whRes] = await Promise.all([
        inventoryApi.getMovements(),
        inventoryApi.listProducts(),
        inventoryApi.listWarehouses(),
      ]);
      setMovements(movRes.data || []);
      setProducts(prodRes.data || []);
      setWarehouses(whRes.data || []);
    } catch {
      error("Failed to load stock movements");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustForm.productId || !adjustForm.warehouseId || adjustForm.delta === 0) {
      error("Please fill in product, warehouse, and a non-zero quantity delta.");
      return;
    }

    setSubmitting(true);
    try {
      await inventoryApi.adjustStock({
        productId: adjustForm.productId,
        warehouseId: adjustForm.warehouseId,
        delta: Number(adjustForm.delta),
        reference: adjustForm.reference || "Manual Adjustment",
      });
      success("Stock adjusted successfully!");
      setAdjustModalOpen(false);
      setAdjustForm({ productId: "", warehouseId: "", delta: 0, reference: "" });
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to adjust stock. Stock cannot go negative.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.productId || !transferForm.fromWarehouseId || !transferForm.toWarehouseId) {
      error("Please select product, origin, and destination warehouses.");
      return;
    }
    if (transferForm.fromWarehouseId === transferForm.toWarehouseId) {
      error("Source and destination warehouses cannot be the same.");
      return;
    }
    if (transferForm.quantity <= 0) {
      error("Transfer quantity must be greater than 0.");
      return;
    }

    setSubmitting(true);
    try {
      await inventoryApi.transferStock({
        productId: transferForm.productId,
        fromWarehouseId: transferForm.fromWarehouseId,
        toWarehouseId: transferForm.toWarehouseId,
        quantity: Number(transferForm.quantity),
        reference: transferForm.reference || "Warehouse Transfer",
      });
      success("Stock transferred successfully!");
      setTransferModalOpen(false);
      setTransferForm({
        productId: "",
        fromWarehouseId: "",
        toWarehouseId: "",
        quantity: 1,
        reference: "",
      });
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Transfer failed. Ensure sufficient source stock.");
    } finally {
      setSubmitting(false);
    }
  };

  // Metrics
  const totalIn = useMemo(
    () =>
      movements
        .filter((m) => m.type === "Receive" || m.quantity > 0)
        .reduce((sum, m) => sum + Math.abs(m.quantity), 0),
    [movements]
  );

  const totalOut = useMemo(
    () =>
      movements
        .filter((m) => m.type === "Issue" || m.type === "Transfer")
        .reduce((sum, m) => sum + Math.abs(m.quantity), 0),
    [movements]
  );

  const columns: Column<StockMovement>[] = [
    {
      header: "Timestamp",
      accessor: (row) => (
        <span className="date-col">
          {new Date(row.occurredOn).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          })}
        </span>
      ),
      sortable: true,
    },
    {
      header: "Product SKU",
      accessor: (row) => <span className="sku-badge">{row.productSku}</span>,
      sortable: true,
    },
    {
      header: "Product Name",
      accessor: (row) => <span className="product-name">{row.productName}</span>,
      sortable: true,
    },
    {
      header: "Type",
      accessor: (row) => <StatusBadge status={row.type} size="sm" />,
      sortable: true,
    },
    {
      header: "From Warehouse",
      accessor: (row) => row.fromWarehouseName || "—",
      sortable: true,
    },
    {
      header: "To Warehouse",
      accessor: (row) => row.toWarehouseName || "—",
      sortable: true,
    },
    {
      header: "Quantity Change (+ / -)",
      accessor: (row) => {
        const isOut = row.type === "Issue" || (row.type === "Adjust" && row.quantity < 0);
        const sign = isOut ? "-" : "+";
        const val = Math.abs(row.quantity);
        return (
          <span className={`qty-pill ${isOut ? "qty-neg" : "qty-pos"}`}>
            {sign}
            {val}
          </span>
        );
      },
      sortable: true,
    },
    {
      header: "Reference",
      accessor: (row) => <span className="ref-tag">{row.reference || "—"}</span>,
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Stock Movement Ledger…" />;

  return (
    <div className="movements-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Stock Movements Ledger (+ / -)</h1>
          <p className="page-desc">
            Complete transaction history and inventory audit trail of additions and deductions
          </p>
        </div>
        <div className="button-group">
          <button className="btn btn-secondary" onClick={() => setTransferModalOpen(true)}>
            ⇄ Transfer Stock
          </button>
          <button className="btn btn-primary" onClick={() => setAdjustModalOpen(true)}>
            ± Adjust Stock
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="kpi-row">
        <StatCard
          title="Total Stock Additions (+)"
          value={`+${totalIn.toLocaleString()}`}
          subtitle="Received & adjusted in"
          color="green"
          icon="📥"
        />
        <StatCard
          title="Total Stock Deductions (-)"
          value={`-${totalOut.toLocaleString()}`}
          subtitle="Issues & transfers out"
          color="red"
          icon="📤"
        />
        <StatCard
          title="Net Stock Delta"
          value={`${totalIn - totalOut >= 0 ? "+" : ""}${(totalIn - totalOut).toLocaleString()}`}
          subtitle="All warehouses combined"
          color={totalIn - totalOut >= 0 ? "blue" : "yellow"}
          icon="⚖️"
        />
        <StatCard
          title="Total Movement Events"
          value={movements.length}
          subtitle="Logged transactions"
          color="purple"
          icon="📜"
        />
      </div>

      {/* Movements Table */}
      <DataTable
        columns={columns}
        data={movements}
        searchPlaceholder="Search by SKU, product, warehouse or reference..."
        pageSize={15}
        emptyMessage="No stock movements recorded yet."
      />

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={adjustModalOpen}
        onClose={() => setAdjustModalOpen(false)}
        title="Manual Stock Adjustment (±)"
      >
        <form onSubmit={handleAdjustSubmit}>
          <FormField
            label="Product"
            name="productId"
            type="select"
            value={adjustForm.productId}
            onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: `${p.sku} — ${p.name}` }))}
            placeholder="Select product to adjust..."
            required
          />

          <FormField
            label="Warehouse"
            name="warehouseId"
            type="select"
            value={adjustForm.warehouseId}
            onChange={(e) => setAdjustForm({ ...adjustForm, warehouseId: e.target.value })}
            options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
            placeholder="Select target warehouse..."
            required
          />

          <FormField
            label="Quantity Delta (positive for +, negative for -)"
            name="delta"
            type="number"
            value={adjustForm.delta}
            onChange={(e) => setAdjustForm({ ...adjustForm, delta: Number(e.target.value) })}
            placeholder="e.g. +10 or -5"
            required
          />

          <FormField
            label="Adjustment Reason / Reference"
            name="reference"
            type="text"
            value={adjustForm.reference}
            onChange={(e) => setAdjustForm({ ...adjustForm, reference: e.target.value })}
            placeholder="e.g. Damaged inventory, annual stock count, cycle count"
          />

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setAdjustModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Applying..." : "Apply Adjustment"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer Stock Modal */}
      <Modal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        title="Inter-Warehouse Stock Transfer"
      >
        <form onSubmit={handleTransferSubmit}>
          <FormField
            label="Product"
            name="productId"
            type="select"
            value={transferForm.productId}
            onChange={(e) => setTransferForm({ ...transferForm, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: `${p.sku} — ${p.name}` }))}
            placeholder="Select product to transfer..."
            required
          />

          <FormField
            label="Source Warehouse (From -)"
            name="fromWarehouseId"
            type="select"
            value={transferForm.fromWarehouseId}
            onChange={(e) => setTransferForm({ ...transferForm, fromWarehouseId: e.target.value })}
            options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
            placeholder="Select source warehouse..."
            required
          />

          <FormField
            label="Destination Warehouse (To +)"
            name="toWarehouseId"
            type="select"
            value={transferForm.toWarehouseId}
            onChange={(e) => setTransferForm({ ...transferForm, toWarehouseId: e.target.value })}
            options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
            placeholder="Select destination warehouse..."
            required
          />

          <FormField
            label="Transfer Quantity"
            name="quantity"
            type="number"
            value={transferForm.quantity}
            onChange={(e) => setTransferForm({ ...transferForm, quantity: Number(e.target.value) })}
            required
          />

          <FormField
            label="Reference"
            name="reference"
            type="text"
            value={transferForm.reference}
            onChange={(e) => setTransferForm({ ...transferForm, reference: e.target.value })}
            placeholder="e.g. WH Rebalance, Urgent Order"
          />

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setTransferModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Transferring..." : "Execute Transfer"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .movements-container {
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

        .button-group {
          display: flex;
          gap: 12px;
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

        .sku-badge {
          font-family: monospace;
          background: #f3f4f6;
          color: #1f2937;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 12px;
          font-weight: 600;
        }

        .product-name {
          font-weight: 500;
          color: #111827;
        }

        .qty-pill {
          display: inline-flex;
          align-items: center;
          padding: 3px 10px;
          border-radius: 9999px;
          font-weight: 700;
          font-size: 13px;
        }

        .qty-pos {
          background: #ecfdf5;
          color: #059669;
        }

        .qty-neg {
          background: #fef2f2;
          color: #dc2626;
        }

        .ref-tag {
          font-size: 12px;
          color: #6b7280;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .movements-container {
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
