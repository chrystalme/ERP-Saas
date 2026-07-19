"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";

export function Nav() {
  const { username, logout } = useAuth();
  return (
    <nav>
      <strong>ERP SaaS</strong>
      <Link href="/dashboard">Dashboard</Link>
      <Link href="/finance">Finance</Link>
      <Link href="/inventory">Inventory</Link>
      <Link href="/procurement">Procurement</Link>
      <Link href="/hr">HR</Link>
      <span style={{ marginLeft: "auto" }}>{username}</span>
      <a href="/login" onClick={logout}>Logout</a>
    </nav>
  );
}
