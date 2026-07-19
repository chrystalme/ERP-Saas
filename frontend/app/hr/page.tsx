"use client";

import { useEffect, useState } from "react";
import { Nav } from "@/components/Nav";
import { api } from "@/lib/api";

export default function HrPage() {
  const [employees, setEmployees] = useState<any[]>([]);
  const [number, setNumber] = useState("");
  const [fullName, setFullName] = useState("");
  const [salary, setSalary] = useState("");

  const load = async () => {
    const res = await api.get("/hr/employees");
    setEmployees(res.data);
  };
  useEffect(() => { load(); }, []);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.post("/hr/employees", {
      employeeNumber: number,
      fullName,
      monthlySalary: Number(salary),
    });
    setNumber(""); setFullName(""); setSalary(""); load();
  };

  return (
    <>
      <Nav />
      <div className="container">
        <div className="card">
          <h2>Employees</h2>
          <form onSubmit={add}>
            <input placeholder="Employee #" value={number} onChange={(e) => setNumber(e.target.value)} />
            <input placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <input placeholder="Monthly salary" type="number" value={salary} onChange={(e) => setSalary(e.target.value)} />
            <button type="submit">Add employee</button>
          </form>
        </div>
        <div className="card">
          <table>
            <thead><tr><th>#</th><th>Name</th><th>Salary</th></tr></thead>
            <tbody>
              {employees.map((e) => (
                <tr key={e.id}><td>{e.employeeNumber}</td><td>{e.fullName}</td><td>{e.monthlySalary}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
