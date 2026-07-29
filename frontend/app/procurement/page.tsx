"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import LoadingSpinner from "@/components/LoadingSpinner";
import { api, procurementApi, inventoryApi, Supplier, CreateSupplierDto, SupplierCategory, CreateSupplierCategoryDto, PurchaseOrder, CreatePurchaseOrderDto, CreatePurchaseOrderLineDto, Product } from "@/lib/api";
import { useAuth } from "@/components/AuthProvider";

export default function ProcurementPage() {
  const { user, hasRole } = useAuth();
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [categories, setCategories] = useState<SupplierCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"suppliers" | "categories" | "purchase-orders">("suppliers");
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showPoForm, setShowPoForm] = useState(false);
  const [supplierFormData, setSupplierFormData] = useState<CreateSupplierDto>({
    name: "",
    contactEmail: "",
    contactPhone: "",
    address: "",
    categoryId: undefined,
  });
  const [categoryFormData, setCategoryFormData] = useState<CreateSupplierCategoryDto>({
    name: "",
    parentCategoryId: undefined,
  });
  const [poFormData, setPoFormData] = useState<CreatePurchaseOrderDto>({
    supplierId: "",
    currencyCode: "USD",
    exchangeRate: 1,
    expectedReceiptDate: undefined,
    lines: [],
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [poLines, setPoLines] = useState<CreatePurchaseOrderLineDto[]>([{ productId: "", quantityOrdered: 1, unitPrice: 0, currencyCode: "USD" }]);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [suppliersRes, categoriesRes, productsRes, posRes] = await Promise.all([
        procurementApi.listSuppliers(),
        procurementApi.listSupplierCategories(),
        inventoryApi.listProducts(),
        procurementApi.listPurchaseOrders(),
      ]);
      setSuppliers(suppliersRes.data);
      setCategories(categoriesRes.data);
      setProducts(productsRes.data);
      setPurchaseOrders(posRes.data);
    } catch (e: any) {
      if (e.response?.status === 401) {
        if (typeof window !== "undefined") window.location.href = "/login";
        return;
      }
      setError(e.response?.data?.error || "Failed to load procurement data. Please try again.");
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

  const validateSupplierForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!supplierFormData.name.trim()) errors.name = "Name is required";
    if (supplierFormData.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supplierFormData.contactEmail)) {
      errors.contactEmail = "Invalid email format";
    }
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateCategoryForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!categoryFormData.name.trim()) errors.name = "Name is required";
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validatePoForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!poFormData.supplierId) errors.supplierId = "Supplier is required";
    if (!poFormData.currencyCode.trim()) errors.currencyCode = "Currency is required";
    if (poFormData.exchangeRate <= 0) errors.exchangeRate = "Exchange rate must be positive";
    if (poLines.length === 0) errors.lines = "At least one line item is required";
    poLines.forEach((line, i) => {
      if (!line.productId) errors[`line-${i}-product`] = `Line ${i + 1}: Product is required`;
      if (line.quantityOrdered <= 0) errors[`line-${i}-qty`] = `Line ${i + 1}: Quantity must be positive`;
      if (line.unitPrice < 0) errors[`line-${i}-price`] = `Line ${i + 1}: Unit price cannot be negative`;
    });
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSupplierSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateSupplierForm()) return;
    setSubmitting(true);
    try {
      await procurementApi.createSupplier(supplierFormData);
      setSupplierFormData({ name: "", contactEmail: "", contactPhone: "", address: "", categoryId: undefined });
      setShowSupplierForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create supplier. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCategorySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateCategoryForm()) return;
    setSubmitting(true);
    try {
      await procurementApi.createSupplierCategory(categoryFormData);
      setCategoryFormData({ name: "", parentCategoryId: undefined });
      setShowCategoryForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create category. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePoSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePoForm()) return;
    setSubmitting(true);
    try {
      await procurementApi.createPurchaseOrder({ ...poFormData, lines: poLines });
      setPoFormData({ supplierId: "", currencyCode: "USD", exchangeRate: 1, expectedReceiptDate: undefined, lines: [] });
      setPoLines([{ productId: "", quantityOrdered: 1, unitPrice: 0, currencyCode: "USD" }]);
      setShowPoForm(false);
      await loadData();
    } catch (e: any) {
      const msg = e.response?.data?.error || "Failed to create purchase order. Please try again.";
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (activeTab === "suppliers") {
      setSupplierFormData(prev => ({ ...prev, [name]: value }));
    } else if (activeTab === "categories") {
      setCategoryFormData(prev => ({ ...prev, [name]: value }));
    } else {
      // Handle numeric fields in PO form
      if (name === "exchangeRate") {
        setPoFormData(prev => ({ ...prev, [name]: Number(value) }));
      } else {
        setPoFormData(prev => ({ ...prev, [name]: value }));
      }
    }
    if (formErrors[name]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handlePoLineChange = (index: number, field: keyof CreatePurchaseOrderLineDto, value: string | number) => {
    setPoLines(prev => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
    const errorKey = `line-${index}-${field}`;
    if (formErrors[errorKey]) {
      setFormErrors(prev => {
        const next = { ...prev };
        delete next[errorKey];
        return next;
      });
    }
  };

  const addPoLine = () => {
    setPoLines(prev => [...prev, { productId: "", quantityOrdered: 1, unitPrice: 0, currencyCode: "USD" }]);
  };

  const removePoLine = (index: number) => {
    if (poLines.length <= 1) return;
    setPoLines(prev => prev.filter((_, i) => i !== index));
  };

  if (loading) return <LoadingSpinner label="Loading procurement data…" />;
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

  const statusBadgeClass = (status: string) => {
    switch (status) {
      case "Approved": return "badge-approved";
      case "Received": return "badge-received";
      case "Cancelled": return "badge-cancelled";
      default: return "badge-draft";
    }
  };

  return (
    <>
      <Nav />
      <div className="container">
        <div className="page-header">
          <h1>Procurement</h1>
          <div className="header-actions">
            <button className={activeTab === "suppliers" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("suppliers")}>
              Suppliers
            </button>
            <button className={activeTab === "categories" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("categories")}>
              Categories
            </button>
            <button className={activeTab === "purchase-orders" ? "btn-secondary active" : "btn-secondary"} onClick={() => setActiveTab("purchase-orders")}>
              Purchase Orders
            </button>
            {activeTab === "suppliers" && hasRole(["ProcurementManager", "ProcurementApprover", "Admin"]) && (
              <button className="btn-primary" onClick={() => setShowSupplierForm(!showSupplierForm)}>
                {showSupplierForm ? "Cancel" : "Add Supplier"}
              </button>
            )}
            {activeTab === "categories" && hasRole(["ProcurementManager", "ProcurementApprover", "Admin"]) && (
              <button className="btn-primary" onClick={() => setShowCategoryForm(!showCategoryForm)}>
                {showCategoryForm ? "Cancel" : "Add Category"}
              </button>
            )}
            {activeTab === "purchase-orders" && hasRole(["ProcurementManager", "ProcurementApprover", "Admin"]) && (
              <button className="btn-primary" onClick={() => setShowPoForm(!showPoForm)}>
                {showPoForm ? "Cancel" : "Add Purchase Order"}
              </button>
            )}
          </div>
        </div>

        {activeTab === "suppliers" && showSupplierForm && (
          <div className="card form-card">
            <h2>Create Supplier</h2>
            <form onSubmit={handleSupplierSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Name <span className="required">*</span></label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="e.g., Acme Corp"
                    value={supplierFormData.name}
                    onChange={handleChange}
                    autoFocus
                    disabled={submitting}
                  />
                  {formErrors.name && <span className="error-text">{formErrors.name}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="contactEmail">Contact Email</label>
                  <input
                    id="contactEmail"
                    name="contactEmail"
                    type="email"
                    placeholder="contact@acme.com"
                    value={supplierFormData.contactEmail}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.contactEmail && <span className="error-text">{formErrors.contactEmail}</span>}
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="contactPhone">Contact Phone</label>
                  <input
                    id="contactPhone"
                    name="contactPhone"
                    type="tel"
                    placeholder="+1 (555) 123-4567"
                    value={supplierFormData.contactPhone}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                </div>
                <div className="form-group">
                  <label htmlFor="categoryId">Category</label>
                  <select
                    id="categoryId"
                    name="categoryId"
                    value={supplierFormData.categoryId || ""}
                    onChange={handleChange}
                    disabled={submitting}
                  >
                    <option value="">— Select Category —</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label htmlFor="address">Address</label>
                <textarea
                  id="address"
                  name="address"
                  rows={3}
                  placeholder="Optional address"
                  value={supplierFormData.address}
                  onChange={handleChange}
                  disabled={submitting}
                />
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Supplier"}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "categories" && showCategoryForm && (
          <div className="card form-card">
            <h2>Create Supplier Category</h2>
            <form onSubmit={handleCategorySubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="name">Name <span className="required">*</span></label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    placeholder="e.g., Raw Materials"
                    value={categoryFormData.name}
                    onChange={handleChange}
                    autoFocus
                    disabled={submitting}
                  />
                  {formErrors.name && <span className="error-text">{formErrors.name}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="parentCategoryId">Parent Category</label>
                  <select
                    id="parentCategoryId"
                    name="parentCategoryId"
                    value={categoryFormData.parentCategoryId || ""}
                    onChange={handleChange}
                    disabled={submitting}
                  >
                    <option value="">— None (Top Level) —</option>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-actions">
                <button type="submit" className="btn-primary" disabled={submitting}>
                  {submitting ? "Creating…" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "purchase-orders" && showPoForm && (
          <div className="card form-card">
            <h2>Create Purchase Order</h2>
            <form onSubmit={handlePoSubmit}>
              <div className="form-row">
                <div className="form-group">
                  <label htmlFor="supplierId">Supplier <span className="required">*</span></label>
                  <select
                    id="supplierId"
                    name="supplierId"
                    value={poFormData.supplierId}
                    onChange={handleChange}
                    disabled={submitting}
                  >
                    <option value="">— Select Supplier —</option>
                    {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                  {formErrors.supplierId && <span className="error-text">{formErrors.supplierId}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="currencyCode">Currency <span className="required">*</span></label>
                  <input
                    id="currencyCode"
                    name="currencyCode"
                    type="text"
                    placeholder="ISO 4217 (USD, EUR, GBP)"
                    value={poFormData.currencyCode}
                    onChange={handleChange}
                    disabled={submitting}
                    maxLength={3}
                  />
                  {formErrors.currencyCode && <span className="error-text">{formErrors.currencyCode}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="exchangeRate">Exchange Rate <span className="required">*</span></label>
                  <input
                    id="exchangeRate"
                    name="exchangeRate"
                    type="number"
                    step="0.0001"
                    min="0.0001"
                    placeholder="1.0000"
                    value={poFormData.exchangeRate}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                  {formErrors.exchangeRate && <span className="error-text">{formErrors.exchangeRate}</span>}
                </div>
                <div className="form-group">
                  <label htmlFor="expectedReceiptDate">Expected Receipt Date</label>
                  <input
                    id="expectedReceiptDate"
                    name="expectedReceiptDate"
                    type="date"
                    value={poFormData.expectedReceiptDate || ""}
                    onChange={handleChange}
                    disabled={submitting}
                  />
                </div>
              </div>

              <h3 style={{ marginTop: 20, marginBottom: 12, fontSize: 16, fontWeight: 600, color: "#1f2933" }}>Line Items</h3>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Product <span className="required">*</span></th>
                      <th>Qty <span className="required">*</span></th>
                      <th>Unit Price <span className="required">*</span></th>
                      <th>Currency</th>
                      <th style={{ width: 48 }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {poLines.map((line, i) => (
                      <tr key={i}>
                        <td>
                          <select
                            value={line.productId}
                            onChange={(e) => handlePoLineChange(i, "productId", e.target.value)}
                            disabled={submitting}
                            style={{ width: "100%" }}
                          >
                            <option value="">— Select Product —</option>
                            {products.map(p => <option key={p.id} value={p.id}>{p.sku} - {p.name}</option>)}
                          </select>
                          {formErrors[`line-${i}-product`] && <span className="error-text">{formErrors[`line-${i}-product`]}</span>}
                        </td>
                        <td>
                          <input
                            type="number"
                            min="1"
                            value={line.quantityOrdered}
                            onChange={(e) => handlePoLineChange(i, "quantityOrdered", Number(e.target.value))}
                            disabled={submitting}
                            style={{ width: "100%" }}
                          />
                          {formErrors[`line-${i}-qty`] && <span className="error-text">{formErrors[`line-${i}-qty`]}</span>}
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            value={line.unitPrice}
                            onChange={(e) => handlePoLineChange(i, "unitPrice", Number(e.target.value))}
                            disabled={submitting}
                            style={{ width: "100%" }}
                          />
                          {formErrors[`line-${i}-price`] && <span className="error-text">{formErrors[`line-${i}-price`]}</span>}
                        </td>
                        <td>
                          <input
                            type="text"
                            maxLength={3}
                            value={line.currencyCode}
                            onChange={(e) => handlePoLineChange(i, "currencyCode", e.target.value.toUpperCase())}
                            disabled={submitting}
                            style={{ width: "100%" }}
                          />
                        </td>
                        <td>
                          <button type="button" className="btn-icon" onClick={() => removePoLine(i)} disabled={submitting || poLines.length <= 1} aria-label="Remove line">
                            ✕
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="form-actions" style={{ marginTop: 16 }}>
                <button type="button" className="btn-secondary" onClick={addPoLine} disabled={submitting}>
                  + Add Line
                </button>
                <button type="submit" className="btn-primary" disabled={submitting} style={{ marginLeft: 8 }}>
                  {submitting ? "Creating…" : "Create Purchase Order"}
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="card table-card">
          <h2>
            {activeTab === "suppliers" ? "Suppliers" : activeTab === "categories" ? "Supplier Categories" : "Purchase Orders"}
          </h2>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  {activeTab === "suppliers" && (
                    <>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Category</th>
                      <th>Status</th>
                    </>
                  )}
                  {activeTab === "categories" && (
                    <>
                      <th>Name</th>
                      <th>Parent Category</th>
                      <th>Status</th>
                    </>
                  )}
                  {activeTab === "purchase-orders" && (
                    <>
                      <th>PO Number</th>
                      <th>Supplier</th>
                      <th>Date</th>
                      <th>Expected</th>
                      <th>Status</th>
                      <th className="amount-col">Total</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {activeTab === "suppliers" ? (
                  suppliers.length === 0 ? (
                    <tr><td colSpan={5} className="empty-state">No suppliers found. Create your first supplier.</td></tr>
                  ) : (
                    suppliers.map((s) => (
                      <tr key={s.id}>
                        <td><strong>{s.name}</strong></td>
                        <td>{s.contactEmail || "—"}</td>
                        <td>{s.contactPhone || "—"}</td>
                        <td>{s.categoryName || "—"}</td>
                        <td><span className={s.isActive ? "badge badge-active" : "badge badge-inactive"}>
                          {s.isActive ? "Active" : "Inactive"}
                        </span></td>
                      </tr>
                    ))
                  )
                ) : activeTab === "categories" ? (
                  categories.length === 0 ? (
                    <tr><td colSpan={3} className="empty-state">No categories found. Create your first category.</td></tr>
                  ) : (
                    categories.map((c) => (
                      <tr key={c.id}>
                        <td><strong>{c.name}</strong></td>
                        <td>{c.parentCategoryName || "—"}</td>
                        <td><span className={c.isActive ? "badge badge-active" : "badge badge-inactive"}>
                          {c.isActive ? "Active" : "Inactive"}
                        </span></td>
                      </tr>
                    ))
                  )
                ) : (
                  purchaseOrders.length === 0 ? (
                    <tr><td colSpan={6} className="empty-state">No purchase orders found. Create your first PO.</td></tr>
                  ) : (
                    purchaseOrders.map((po) => (
                      <tr key={po.id}>
                        <td><code>{po.poNumber}</code></td>
                        <td>{po.supplierName}</td>
                        <td>{new Date(po.orderDate).toLocaleDateString()}</td>
                        <td>{po.expectedReceiptDate ? new Date(po.expectedReceiptDate).toLocaleDateString() : "—"}</td>
                        <td><span className={`badge ${statusBadgeClass(po.status)}`}>{po.status}</span></td>
                        <td className="amount-col">${po.lines.reduce((sum, l) => sum + l.quantityOrdered * l.unitPrice, 0).toLocaleString()}</td>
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
        .btn-icon {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 14px;
          color: #ef4444;
          padding: 4px 8px;
          border-radius: 4px;
        }
        .btn-icon:hover:not(:disabled) { background: #fef2f2; }
        .btn-icon:disabled { opacity: 0.4; cursor: not-allowed; }
        .card { background: #fff; border: 1px solid #e5e7eb; border-radius: 10px; padding: 20px; box-shadow: 0 1px 3px rgba(0,0,0,0.04); }
        .form-card { margin-bottom: 24px; }
        .form-card h2 { margin: 0 0 16px; font-size: 18px; font-weight: 600; color: #1f2933; }
        .form-card h3 { margin: 0 0 12px; font-size: 16px; font-weight: 600; color: #1f2933; }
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
        .form-group input:disabled, .form-group select:disabled, .form-group textarea:disabled { background: #f9fafb; color: #9ca3af; }
        .error-text { display: block; margin-top: 4px; font-size: 12px; color: #ef4444; }
        .form-actions { margin-top: 8px; display: flex; gap: 8px; }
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
        .badge-draft { background: #e0e7ff; color: #3730a3; }
        .badge-approved { background: #dcfce7; color: #166534; }
        .badge-received { background: #dbeafe; color: #1e40af; }
        .badge-cancelled { background: #fee2e2; color: #991b1b; }
        .empty-state { text-align: center; color: #94a3b8; padding: 40px 20px; font-style: italic; }
        .amount-col { font-family: monospace; font-weight: 600; color: #059669; }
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