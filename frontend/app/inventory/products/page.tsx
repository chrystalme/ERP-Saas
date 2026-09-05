"use client";

import React, { useState, useEffect } from "react";
import LoadingSpinner from "@/components/LoadingSpinner";
import { DataTable, Column } from "@/components/DataTable";
import { Modal } from "@/components/Modal";
import { FormField } from "@/components/FormField";
import { StatCard } from "@/components/StatCard";
import { useToast } from "@/components/Toast";
import { inventoryApi, Product, CreateProductDto } from "@/lib/api";

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<CreateProductDto>({
    sku: "",
    name: "",
    description: "",
    unitOfMeasure: "EA",
    standardCost: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await inventoryApi.listProducts();
      setProducts(res.data || []);
    } catch {
      error("Failed to load products list");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.sku.trim() || !form.name.trim()) {
      error("SKU and Name are required");
      return;
    }
    setSubmitting(true);
    try {
      await inventoryApi.createProduct(form);
      success("Product created successfully!");
      setModalOpen(false);
      setForm({ sku: "", name: "", description: "", unitOfMeasure: "EA", standardCost: 0 });
      loadProducts();
    } catch (err: any) {
      error(err.response?.data?.error || "Failed to create product");
    } finally {
      setSubmitting(false);
    }
  };

  const columns: Column<Product>[] = [
    {
      header: "SKU",
      accessor: (r) => <span className="sku-badge">{r.sku}</span>,
      sortable: true,
    },
    {
      header: "Product Name",
      accessor: (r) => <span className="product-title">{r.name}</span>,
      sortable: true,
    },
    {
      header: "Description",
      accessor: (r) => <span className="desc-text">{r.description || "—"}</span>,
    },
    {
      header: "UOM",
      accessor: (r) => <span className="uom-tag">{r.unitOfMeasure}</span>,
      sortable: true,
    },
    {
      header: "Reorder Point",
      accessor: (r) => r.defaultReorderPoint ?? "—",
      sortable: true,
    },
    {
      header: "Max Stock",
      accessor: (r) => r.defaultMaxLevel ?? "—",
      sortable: true,
    },
    {
      header: "Standard Cost",
      accessor: (r) =>
        r.standardCost != null ? `$${Number(r.standardCost).toFixed(2)}` : "—",
      sortable: true,
    },
  ];

  if (loading) return <LoadingSpinner label="Loading Products Catalog…" />;

  return (
    <div className="products-container">
      <div className="header-row">
        <div>
          <h1 className="page-title">Products Master Data</h1>
          <p className="page-desc">Catalog of stock keeping units (SKUs) and standard costing</p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>
          + Add New SKU
        </button>
      </div>

      <div className="kpi-row">
        <StatCard
          title="Active SKUs"
          value={products.length}
          subtitle="Catalog total"
          color="blue"
          icon="📦"
        />
        <StatCard
          title="Configured Reorder Rules"
          value={products.filter((p) => p.defaultReorderPoint != null).length}
          subtitle="Automatic replenishment"
          color="purple"
          icon="⚙️"
        />
      </div>

      <DataTable
        columns={columns}
        data={products}
        searchPlaceholder="Search products by SKU or name..."
        pageSize={15}
        emptyMessage="No products found."
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create New Product (SKU)">
        <form onSubmit={handleSubmit}>
          <FormField
            label="Product SKU"
            name="sku"
            value={form.sku}
            onChange={(e) => setForm({ ...form, sku: e.target.value })}
            placeholder="e.g. SKU-1001"
            required
          />
          <FormField
            label="Product Name"
            name="name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g. Industrial Hydraulic Filter"
            required
          />
          <FormField
            label="Description"
            name="description"
            type="textarea"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Technical specs, supplier notes..."
          />
          <FormField
            label="Unit of Measure (UOM)"
            name="unitOfMeasure"
            value={form.unitOfMeasure}
            onChange={(e) => setForm({ ...form, unitOfMeasure: e.target.value })}
            placeholder="e.g. EA, KG, BOX, MTR"
            required
          />
          <FormField
            label="Standard Cost ($)"
            name="standardCost"
            type="number"
            step="0.01"
            value={form.standardCost}
            onChange={(e) => setForm({ ...form, standardCost: Number(e.target.value) })}
          />

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? "Saving..." : "Create Product"}
            </button>
          </div>
        </form>
      </Modal>

      <style jsx>{`
        .products-container {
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

        .desc-text {
          color: #6b7280;
          font-size: 13px;
        }

        .uom-tag {
          background: #e0f2fe;
          color: #0369a1;
          padding: 2px 6px;
          border-radius: 4px;
          font-size: 11px;
          font-weight: 600;
        }

        .modal-actions {
          display: flex;
          justify-content: flex-end;
          gap: 12px;
          margin-top: 24px;
        }

        @media (max-width: 768px) {
          .products-container {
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
