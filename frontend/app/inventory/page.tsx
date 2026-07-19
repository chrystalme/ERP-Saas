"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import { api } from "@/lib/api";

export default function InventoryPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");

  const load = async () => {
    const res = await api.get("/inventory/products");
    setProducts(res.data);
  };
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/inventory/products", { sku, name });
    setSku(""); setName(""); load();
  };

  return (
    <>
      <Nav />
      <div className="container">
        <div className="card">
          <h2>Products</h2>
          <form onSubmit={add}>
            <input placeholder="SKU" value={sku} onChange={(e) => setSku(e.target.value)} />
            <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <button type="submit">Add product</button>
          </form>
        </div>
        <div className="card">
          <table>
            <thead><tr><th>SKU</th><th>Name</th></tr></thead>
            <tbody>
              {products.map((p) => (<tr key={p.id}><td>{p.sku}</td><td>{p.name}</td></tr>))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
