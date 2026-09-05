"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { StatusBadge } from "@/components/StatusBadge";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import {
  procurementApi,
  inventoryApi,
  PurchaseOrder,
  Supplier,
  Product,
  Warehouse,
} from "@/lib/api";

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);

  // Create PO Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [lines, setLines] = useState<
    { productId: string; quantityOrdered: number; unitPrice: number }[]
  >([{ productId: "", quantityOrdered: 10, unitPrice: 25.0 }]);

  // Receive Modal
  const [receiveModalOpen, setReceiveModalOpen] = useState(false);
  const [selectedPo, setSelectedPo] = useState<PurchaseOrder | null>(null);
  const [targetWarehouseId, setTargetWarehouseId] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordersRes, suppRes, prodRes, whRes] = await Promise.all([
        procurementApi.listPurchaseOrders(statusFilter === "all" ? undefined : statusFilter),
        procurementApi.listSuppliers(),
        inventoryApi.listProducts(),
        inventoryApi.listWarehouses(),
      ]);
      setOrders(ordersRes.data || []);
      setSuppliers(suppRes.data || []);
      setProducts(prodRes.data || []);
      setWarehouses(whRes.data || []);
    } catch {
      error("Failed to load purchase orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const addLine = () => {
    setLines([...lines, { productId: "", quantityOrdered: 10, unitPrice: 25.0 }]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 1) return;
    setLines(lines.filter((_, i) => i !== index));
  };

  const updateLine = (index: number, field: string, val: any) => {
    const next = [...lines];
    next[index] = { ...next[index], [field]: val };
    setLines(next);
  };

  const totalPoAmount = lines.reduce(
    (sum, l) => sum + Number(l.quantityOrdered || 0) * Number(l.unitPrice || 0),
    0
  );

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId || lines.some((l) => !l.productId || l.quantityOrdered <= 0)) {
      error("Select a supplier and ensure all lines have product & quantity");
      return;
    }

    setSubmitting(true);
    try {
      await procurementApi.createPurchaseOrder({
        supplierId,
        currencyCode: "USD",
        exchangeRate: 1,
        lines: lines.map((l) => ({
          productId: l.productId,
          quantityOrdered: Number(l.quantityOrdered),
          unitPrice: Number(l.unitPrice),
          currencyCode: "USD",
        })),
      });
      success("Purchase order created successfully!");
      setCreateOpen(false);
      setSupplierId("");
      setLines([{ productId: "", quantityOrdered: 10, unitPrice: 25.0 }]);
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create PO");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPo || !targetWarehouseId) {
      error("Select target warehouse for goods receipt");
      return;
    }

    setSubmitting(true);
    try {
      // Receive each line into the warehouse
      for (const line of selectedPo.lines || []) {
        await procurementApi.receivePO({
          poId: selectedPo.id,
          lineId: line.id,
          quantityReceived: line.quantityOrdered,
          unitCost: line.unitPrice,
        });
      }
      success("Goods received! Stock levels updated and journal entry posted.");
      setReceiveModalOpen(false);
      setSelectedPo(null);
      loadData();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to receive goods");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<PurchaseOrder>[] = [
    {
      header: "PO #",
      accessor: (r) => <span className="po-pill">{r.poNumber}</span>,
      sortable: true,
    },
    {
      header: "Supplier",
      accessor: (r) => <span className="supp-name">{r.supplierName}</span>,
      sortable: true,
    },
    {
      header: "Order Date",
      accessor: (r) => new Date(r.orderDate).toLocaleDateString(),
      sortable: true,
    },
    {
      header: "Lines",
      accessor: (r) => `${r.lines?.length || 0} items`,
      sortable: true,
    },
    {
      header: "Status",
      accessor: (r) => <StatusBadge status={r.status} size="sm" />,
      sortable: true,
    },
    {
      header: "Workflow Action",
      accessor: (r) => {
        if (r.status === "Approved") {
          return (
            <button
              className="action-btn receive-btn"
              onClick={() => {
                setSelectedPo(r);
                setReceiveModalOpen(true);
              }}
            >
              📥 Receive Goods
            </button>
          );
        }
        return <span className="completed-tag">✓ {r.status}</span>;
      },
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Purchase Orders…" />;

  return (
    <div className="po-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Purchase Orders & Receipts</h1>
          <p className="page-desc">
            Procurement lifecycle: PO generation, vendor orders, warehouse receipting & inventory updates
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreateOpen(true)}>
          + Create Purchase Order
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Total Orders"
          value={orders.length}
          color="blue"
          icon="📋"
        />
        <StatCard
          title="Pending Delivery"
          value={orders.filter((o) => o.status === "Approved").length}
          subtitle="Ready for goods receipt"
          color="yellow"
          icon="🚚"
        />
        <StatCard
          title="Completed Receipts"
          value={orders.filter((o) => o.status === "Received").length}
          subtitle="Inventory credited"
          color="green"
          icon="✓"
        />
      </div>

      <div className="filter-row">
        <label className="filter-label">
          Order Status:
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="filter-select"
          >
            <option value="all">All Orders</option>
            <option value="Draft">Draft</option>
            <option value="Approved">Approved (In Transit)</option>
            <option value="Received">Received (Completed)</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </label>
      </div>

      <DataTable
        columns={columns}
        data={orders}
        searchPlaceholder="Search orders by PO number or supplier..."
        pageSize={15}
        emptyMessage="No purchase orders found."
      />

      {/* Receive Goods Modal */}
      <Modal
        isOpen={receiveModalOpen}
        onClose={() => setReceiveModalOpen(false)}
        title={`Receive Goods: ${selectedPo?.poNumber}`}
      >
        <form onSubmit={handleReceiveSubmit}>
          <p style={{ fontSize: 14, color: "#4b5563", marginBottom: 16 }}>
            Confirm delivery of all line items from <strong>{selectedPo?.supplierName}</strong>.
            This will increment stock quantities in the destination warehouse and post the corresponding inventory journal entry.
          </p>

          <FormField
            label="Receiving Warehouse"
            name="warehouseId"
            type="select"
            value={targetWarehouseId}
            onChange={(e) => setTargetWarehouseId(e.target.value)}
            options={warehouses.map((w) => ({ value: w.id, label: `${w.code} — ${w.name}` }))}
            placeholder="Select receiving location..."
            required
          />

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setReceiveModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Receiving…" : "Confirm Goods Receipt (GRN)"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Create PO Modal */}
      <Modal isOpen={createOpen} onClose={() => setCreateOpen(false)} title="Issue Purchase Order" size="lg">
        <form onSubmit={handleCreateSubmit}>
          <FormField
            label="Supplier"
            name="supplierId"
            type="select"
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            options={suppliers.map((s) => ({ value: s.id, label: s.name }))}
            placeholder="Select supplier..."
            required
          />

          <div className="lines-header">
            <h4>Order Items</h4>
            <button type="button" className="btn btn-secondary btn-sm" onClick={addLine}>
              + Add Item
            </button>
          </div>

          <div className="lines-list">
            {lines.map((line, idx) => (
              <div key={idx} className="line-row">
                <select
                  value={line.productId}
                  onChange={(e) => updateLine(idx, "productId", e.target.value)}
                  className="product-select"
                  required
                >
                  <option value="">Select SKU...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name}
                    </option>
                  ))}
                </select>

                <input
                  type="number"
                  placeholder="Qty"
                  value={line.quantityOrdered || ""}
                  onChange={(e) => updateLine(idx, "quantityOrdered", e.target.value)}
                  className="qty-input"
                  min="1"
                  required
                />

                <input
                  type="number"
                  step="0.01"
                  placeholder="Unit Price ($)"
                  value={line.unitPrice || ""}
                  onChange={(e) => updateLine(idx, "unitPrice", e.target.value)}
                  className="price-input"
                  min="0"
                  required
                />

                <span className="line-total">
                  ${(Number(line.quantityOrdered || 0) * Number(line.unitPrice || 0)).toFixed(2)}
                </span>

                {lines.length > 1 && (
                  <button type="button" className="del-btn" onClick={() => removeLine(idx)}>
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="po-total-box">
            <span>Total Commitment:</span>
            <strong>${totalPoAmount.toFixed(2)} USD</strong>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Issuing…" : "Issue Purchase Order"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .po-container {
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

        .btn-sm {
          padding: 4px 10px;
          font-size: 12px;
        }

        .kpi-row {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .filter-row {
          margin-bottom: 16px;
        }

        .filter-label {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 13px;
          color: #4b5563;
        }

        .filter-select {
          padding: 6px 10px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .po-pill {
          font-family: monospace;
          background: #f3f4f6;
          color: #2563eb;
          font-weight: 600;
          padding: 2px 6px;
          border-radius: 4px;
        }

        .supp-name {
          font-weight: 500;
          color: #111827;
        }

        .receive-btn {
          background: #ecfdf5;
          color: #059669;
          border: 1px solid #a7f3d0;
          border-radius: 6px;
          padding: 4px 10px;
          font-size: 12px;
          cursor: pointer;
          font-weight: 500;
        }

        .receive-btn:hover {
          background: #d1fae5;
        }

        .completed-tag {
          color: #6b7280;
          font-size: 12px;
        }

        .lines-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin: 16px 0 8px;
        }

        .lines-header h4 {
          margin: 0;
          font-size: 14px;
        }

        .lines-list {
          display: flex;
          flex-direction: column;
          gap: 8px;
          margin-bottom: 16px;
        }

        .line-row {
          display: flex;
          gap: 8px;
          align-items: center;
        }

        .product-select {
          flex: 3;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .qty-input {
          width: 80px;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .price-input {
          width: 100px;
          padding: 6px 8px;
          border: 1px solid #d1d5db;
          border-radius: 6px;
          font-size: 13px;
        }

        .line-total {
          width: 90px;
          font-family: monospace;
          font-weight: 600;
          text-align: right;
        }

        .del-btn {
          background: none;
          border: none;
          color: #ef4444;
          cursor: pointer;
          font-size: 14px;
        }

        .po-total-box {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          font-size: 14px;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .po-container {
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
