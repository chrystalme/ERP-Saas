"use client";

import React, { useState, useEffect, useMemo } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { StatCard } from "@/components/StatCard";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { useToast } from "@/components/Toast";
import { inventoryApi, StockLevelDetail, Product, Warehouse } from "@/lib/api";

export default function StockLevelsPage() {
  const [stockLevels, setStockLevels] = useState<StockLevelDetail[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);

  // Forms
  const [adjustForm, setAdjustForm] = useState({
    productId: "",
    warehouseId: "",
    delta: 0,
    reference: "",
  });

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
      const [levelsRes, prodRes, whRes] = await Promise.all([
        inventoryApi.getStockLevels(),
        inventoryApi.listProducts(),
        inventoryApi.listWarehouses(),
      ]);
      setStockLevels(levelsRes.data || []);
      setProducts(prodRes.data || []);
      setWarehouses(whRes.data || []);
    } catch {
      error("Failed to load inventory stock levels");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustForm.productId || !adjustForm.warehouseId || adjustForm.delta === 0) {
      error("Select product, warehouse, and provide a non-zero delta.");
      return;
    }
    setSubmitting(true);
    try {
      await inventoryApi.adjustStock({
        productId: adjustForm.productId,
        warehouseId: adjustForm.warehouseId,
        delta: Number(adjustForm.delta),
        reference: adjustForm.reference || "Level Adjustment",
      });
      success("Stock level updated successfully!");
      setAdjustModalOpen(false);
      setAdjustForm({ productId: "", warehouseId: "", delta: 0, reference: "" });
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Adjustment failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferForm.productId || !transferForm.fromWarehouseId || !transferForm.toWarehouseId) {
      error("Please fill in all transfer requirements.");
      return;
    }
    if (transferForm.fromWarehouseId === transferForm.toWarehouseId) {
      error("Origin and destination must be different.");
      return;
    }
    setSubmitting(true);
    try {
      await inventoryApi.transferStock({
        productId: transferForm.productId,
        fromWarehouseId: transferForm.fromWarehouseId,
        toWarehouseId: transferForm.toWarehouseId,
        quantity: Number(transferForm.quantity),
        reference: transferForm.reference || "Level Transfer",
      });
      success("Stock transferred successfully!");
      setTransferModalOpen(false);
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Transfer failed");
    } finally {
      setSubmitting(false);
    }
  };

  // Metrics
  const totalValuation = useMemo(
    () => stockLevels.reduce((sum, s) => sum + (s.totalValue || 0), 0),
    [stockLevels]
  );
  const totalUnits = useMemo(
    () => stockLevels.reduce((sum, s) => sum + (s.quantity || 0), 0),
    [stockLevels]
  );
  const lowStockCount = useMemo(
    () =>
      stockLevels.filter(
        (s) => s.reorderPoint != null && s.quantity <= (s.reorderPoint || 0)
      ).length,
    [stockLevels]
  );

  const columns: Column<StockLevelDetail>[] = [
    {
      header: "SKU",
      accessor: (r) => <span className="sku-badge">{r.productSku}</span>,
      sortable: true,
    },
    {
      header: "Product Name",
      accessor: (r) => <span className="product-title">{r.productName}</span>,
      sortable: true,
    },
    {
      header: "Warehouse",
      accessor: (r) => `${r.warehouseCode} (${r.warehouseName})`,
      sortable: true,
    },
    {
      header: "Quantity on Hand",
      accessor: (r) => {
        const isLow = r.reorderPoint != null && r.quantity <= (r.reorderPoint || 0);
        return (
          <span className={`qty-val ${isLow ? "qty-warn" : ""}`}>
            {r.quantity} {r.unitOfMeasure}
          </span>
        );
      },
      sortable: true,
    },
    {
      header: "Reorder Point",
      accessor: (r) => r.reorderPoint ?? "—",
      sortable: true,
    },
    {
      header: "Avg Cost ($)",
      accessor: (r) => `$${Number(r.averageCost).toFixed(2)}`,
      sortable: true,
    },
    {
      header: "Total Value ($)",
      accessor: (r) => (
        <span className="value-cell">${Number(r.totalValue).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
      ),
      sortable: true,
    },
    {
      header: "Stock Status",
      accessor: (r) => {
        let status = "In Stock";
        if (r.quantity <= 0) status = "Out of Stock";
        else if (r.reorderPoint != null && r.quantity <= r.reorderPoint) status = "Low Stock";
        return <StatusBadge status={status} size="sm" />;
      },
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Real-Time Stock Levels…" />;

  return (
    <div className="levels-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Warehouse Stock Levels</h1>
          <p className="page-desc">Real-time inventory quantities, reorder thresholds, and valuations</p>
        </div>
        <div className="button-group">
          <button className="btn btn-secondary" onClick={() => setTransferModalOpen(true)}>
            ⇄ Transfer Stock
          </button>
          <button className="btn btn-primary" onClick={() => setAdjustModalOpen(true)}>
            ± Quick Adjust
          </button>
        </div>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Total Stock Valuation"
          value={`$${Math.round(totalValuation).toLocaleString()}`}
          color="purple"
          icon="💰"
        />
        <StatCard
          title="Total Physical Units"
          value={totalUnits.toLocaleString()}
          color="blue"
          icon="📦"
        />
        <StatCard
          title="Low Stock Warning"
          value={lowStockCount}
          subtitle="SKUs below threshold"
          color={lowStockCount > 0 ? "red" : "green"}
          icon="⚠️"
        />
        <StatCard
          title="Active Stock Records"
          value={stockLevels.length}
          color="green"
          icon="📊"
        />
      </div>

      <DataTable
        columns={columns}
        data={stockLevels}
        searchPlaceholder="Search by SKU, product name, warehouse..."
        pageSize={15}
        emptyMessage="No stock levels recorded."
      />

      {/* Adjust Modal */}
      <Modal isOpen={adjustModalOpen} onClose={() => setAdjustModalOpen(false)} title="Adjust Stock Quantity">
        <form onSubmit={handleAdjust}>
          <FormField
            label="Product"
            name="productId"
            type="select"
            value={adjustForm.productId}
            onChange={(e) => setAdjustForm({ ...adjustForm, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: `${p.sku} — ${p.name}` }))}
            placeholder="Select product..."
            required
          />
          <FormField
            label="Warehouse"
            name="warehouseId"
            type="select"
            value={adjustForm.warehouseId}
            onChange={(e) => setAdjustForm({ ...adjustForm, warehouseId: e.target.value })}
            options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
            placeholder="Select warehouse..."
            required
          />
          <FormField
            label="Quantity Delta (+ for in, - for out)"
            name="delta"
            type="number"
            value={adjustForm.delta}
            onChange={(e) => setAdjustForm({ ...adjustForm, delta: Number(e.target.value) })}
            required
          />
          <FormField
            label="Reference"
            name="reference"
            value={adjustForm.reference}
            onChange={(e) => setAdjustForm({ ...adjustForm, reference: e.target.value })}
            placeholder="Reason for adjustment"
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setAdjustModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Applying..." : "Confirm Adjustment"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer Modal */}
      <Modal isOpen={transferModalOpen} onClose={() => setTransferModalOpen(false)} title="Stock Relocation Transfer">
        <form onSubmit={handleTransfer}>
          <FormField
            label="Product"
            name="productId"
            type="select"
            value={transferForm.productId}
            onChange={(e) => setTransferForm({ ...transferForm, productId: e.target.value })}
            options={products.map((p) => ({ value: p.id, label: `${p.sku} — ${p.name}` }))}
            placeholder="Select product..."
            required
          />
          <FormField
            label="From Warehouse"
            name="fromWarehouseId"
            type="select"
            value={transferForm.fromWarehouseId}
            onChange={(e) => setTransferForm({ ...transferForm, fromWarehouseId: e.target.value })}
            options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
            placeholder="Origin warehouse..."
            required
          />
          <FormField
            label="To Warehouse"
            name="toWarehouseId"
            type="select"
            value={transferForm.toWarehouseId}
            onChange={(e) => setTransferForm({ ...transferForm, toWarehouseId: e.target.value })}
            options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
            placeholder="Destination warehouse..."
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
            value={transferForm.reference}
            onChange={(e) => setTransferForm({ ...transferForm, reference: e.target.value })}
            placeholder="Transfer note / reference"
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setTransferModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Processing..." : "Transfer Stock"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .levels-container {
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

        .product-title {
          font-weight: 600;
          color: #111827;
        }

        .qty-val {
          font-weight: 600;
        }

        .qty-warn {
          color: #dc2626;
        }

        .value-cell {
          font-family: monospace;
          font-weight: 600;
          color: #059669;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .levels-container {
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
