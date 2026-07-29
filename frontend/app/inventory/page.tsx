"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import LoadingSpinner from "@/components/LoadingSpinner";
import { api, inventoryApi, Product, CreateProductDto, Warehouse, CreateWarehouseDto } from "@/lib/api";

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"products" | "warehouses">("products");
  const [showProductForm, setShowProductForm] = useState(false);
  const [showWarehouseForm, setShowWarehouseForm] = useState(false);
  const [productFormData, setProductFormData] = useState<CreateProductDto>({
    sku: "",
    name: "",
    description: "",
    unitOfMeasure: "EA",
    standardCost: 0,
  });
  const [warehouseFormData, setWarehouseFormData] = useState<CreateWarehouseDto>({
    code: "",
    name: "",
    address: "",
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [productsRes, warehousesRes] = await Promise.all([
        inventoryApi.listProducts(),
        inventoryApi.listWarehouses(),
      ]);
      setProducts(productsRes.data);
      setWarehouses(warehousesRes.data);
    } catch (e: any) {
      if (e.response?.status === 401) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return;
      }
      setError(e.response?.data?.error || "Failed to load inventory data. Please try again.");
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

  const validateProductForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!productFormData.sku.trim()) errors.sku = "SKU is required";
    if (!productFormData.name.trim()) errors.name = "Name is required";
    if (!productFormData.unitOfMeasure.trim()) errors.unitOfMeasure = "Unit of measure is required";
    if (productFormData.standardCost < 0) errors.standardCost = "Standard cost cannot be negative";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateWarehouseForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!warehouseFormData.code.trim()) errors.code = "Code is required";
    if (!warehouseFormData.name.trim()) errors.name = "Name is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateProductForm()) return;
    setSubmitting(true);
    try {
      await inventoryApi.createProduct(productFormData);
      setProductFormData({ sku: "", name: "", description: "", unitOfMeasure: "EA", standardCost: 0 });
      setShowProductForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create product. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleWarehouseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateWarehouseForm()) return;
    setSubmitting(true);
    try {
      await inventoryApi.createWarehouse(warehouseFormData);
      setWarehouseFormData({ code: "", name: "", address: "" });
      setShowWarehouseForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create warehouse. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (activeTab === "products") {
      // Handle numeric fields
      if (name === "standardCost" || name === "averageCost") {
        setProductFormData(prev => ({ ...prev, [name]: Number(value) }));
      } else {
        setProductFormData(prev => ({ ...prev, [name]: value }));
      }
    } else {
      setWarehouseFormData(prev => ({ ...prev, [name]: value }));
    }
    if (formErrors[name]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  if (loading) return <LoadingSpinner label="Loading inventory data…" />;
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
          <h1>Inventory</h1>
          <div className="header-actions">
            <button className={activeTab === "products" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("products")}>
              Products
            </button>
            <button className={activeTab === "warehouses" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("warehouses")}>
              Warehouses
            </button>
            {activeTab === "products" && (
              <button className="btn-primary" onClick={() => setShowProductForm(!showProductForm)}>
                {showProductForm ? "Cancel" : "Add Product"}
              </button>
            )}
            {activeTab === "warehouses" && (
              <button className="btn-primary" onClick={() => setShowWarehouseForm(!showWarehouseForm)}>
                {showWarehouseForm ? "Cancel" : "Add Warehouse"}
              </button>
            )}
          </div>
        </div>

        {activeTab === "products" && showProductForm && (
          <div className="card form-card">
            <h2>Create Product</h2>
            <form onSubmit={handleProductSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="sku">SKU <span className="required">*</span></label>
                  <input
                    id="sku"
                    name="sku"
                    type="text"
                    placeholder="e.g., PROD-001"
                    value={productFormData.sku}
                    onChange={handleChange}
                    autoFocus
                    disabled={submitting}
                  />
                  {formErrors.sku && <span className="error-text">{formErrors.sku}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="name">Name <span className="required">*</span></label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="e.g., Widget A"
                    value={productFormData.name}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.name && <span className="error-text">{formErrors.name}</span>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="unitOfMeasure">Unit of Measure <span className="required">*</span></label>
                  <input
                    id="unitOfMeasure"
                    name="unitOfMeasure"
                    type="text"
                    placeholder="e.g., EA, KG, M, PCS"
                    value={productFormData.unitOfMeasure}
                    onChange={handleChange}
                    disabled={submitting}
                    maxLength={10}
                  />
                  {formErrors.unitOfMeasure && <span className="error-text">{formErrors.unitOfMeasure}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="standardCost">Standard Cost <span className="required">*</span></label>
                  <input
                    id="standardCost"
                    name="standardCost"
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={productFormData.standardCost}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.standardCost && <span className="error-text">{formErrors.standardCost}</span>}
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="description">Description</label>
                <textarea
                  id="description"
                  name="description"
                  rows={3}
                  placeholder="Optional description"
                  value={productFormData.description}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "warehouses" && showWarehouseForm && (
          <div className="card form-card">
            <h2>Create Warehouse</h2>
            <form onSubmit={handleWarehouseSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="code">Code <span className="required">*</span></label>
                  <input
                    id="code"
                    name="code"
                    type="text"
                    placeholder="e.g., WH-01"
                    value={warehouseFormData.code}
                    onChange={handleChange}
                    autoFocus
                    disabled={submitting}
                  />
                  {formErrors.code && <span className="error-text">{formErrors.code}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="name">Name <span className="required">*</span></label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="e.g., Main Warehouse"
                    value={warehouseFormData.name}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.name && <span className="error-text">{formErrors.name}</span>}
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="address">Address</label>
                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  placeholder="Optional address"
                  value={warehouseFormData.address}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Warehouse"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="card table-card">
          <h2>{activeTab === "products" ? "Products" : "Warehouses"}</h2>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  {activeTab === "products" ? (
                    <>
                      <th>SKU</th>
                      <th>Name</th>
                      <th>UOM</th>
                      <th>Std Cost</th>
                      <th>Avg Cost</th>
                      <th>Status</th>
                    </>
                  ) : (
                    <>
                      <th>Code</th>
                      <th>Name</th>
                      <th>Address</th>
                      <th>Status</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {activeTab === "products" ? (
                  products.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="empty-state">No products found. Create your first product.</td>
                    </tr>
                  ) : (
                    products.map((p) => (
                      <tr key={p.id}>
                        <td><code>{p.sku}</code></td>
                        <td>{p.name}</td>
                        <td>{p.unitOfMeasure}</td>
                        <td>${p.standardCost.toFixed(2)}</td>
                        <td>${p.averageCost.toFixed(2)}</td>
                        <td><span className={p.isActive ? "badge badge-active" : "badge badge-inactive"}>
                          {p.isActive ? "Active" : "Inactive"}
                        </span></td>
                      </tr>
                    ))
                  )
                ) : (
                  warehouses.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="empty-state">No warehouses found. Create your first warehouse.</td>
                    </tr>
                  ) : (
                    warehouses.map((w) => (
                      <tr key={w.id}>
                        <td><code>{w.code}</code></td>
                        <td>{w.name}</td>
                        <td>{w.address || "—"}</td>
                        <td><span className={w.isActive ? "badge badge-active" : "badge badge-inactive"}>
                          {w.isActive ? "Active" : "Inactive"}
                        </span></td>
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
        .form-group input:disabled, .form-group textarea:disabled { background: #f9fafb; color: #9ca3af; }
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
        .empty-state { text-align: center; color: #94a3b8; padding: 40px 20px; font-style: italic; }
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