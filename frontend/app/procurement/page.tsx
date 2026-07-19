"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import { api } from "@/lib/api";

export default function ProcurementPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [name, setName] = useState("");

  const load = async () => {
    const res = await api.get("/procurement/suppliers");
    setSuppliers(res.data);
  };
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/procurement/suppliers", { name });
    setName(""); load();
  };

  return (
    <>
      <Nav />
      <div className="container">
        <div className="card">
          <h2>Suppliers</h2>
          <form onSubmit={add}>
            <input placeholder="Supplier name" value={name} onChange={(e) => setName(e.target.value)} />
            <button type="submit">Add supplier</button>
          </form>
        </div>
        <div className="card">
          <table>
            <thead><tr><th>Name</th></tr></thead>
            <tbody>
              {suppliers.map((s) => (<tr key={s.id}><td>{s.name}</td></tr>))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
