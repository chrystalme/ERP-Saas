"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import { api } from "@/lib/api";

export default function FinancePage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState("Asset");

  const load = async () => {
    const res = await api.get("/finance/accounts");
    setAccounts(res.data);
  };
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/finance/accounts", { code, name, type });
    setCode(""); setName(""); load();
  };

  return (
    <>
      <Nav />
      <div className="container">
        <div className="card">
          <h2>Chart of Accounts</h2>
          <form onSubmit={add}>
            <input placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} />
            <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <select value={type} onChange={(e) => setType(e.target.value)}>
              <option>Asset</option><option>Liability</option><option>Equity</option>
              <option>Revenue</option><option>Expense</option>
            </select>
            <button type="submit">Add account</button>
          </form>
        </div>
        <div className="card">
          <table>
            <thead><tr><th>Code</th><th>Name</th><th>Type</th></tr></thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.id}><td>{a.code}</td><td>{a.name}</td><td>{a.type}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
