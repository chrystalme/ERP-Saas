"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/AuthProvider";

type RoleName =
  | "SuperAdmin"
  | "Admin"
  | "FinanceAdmin"
  | "FinanceApprover"
  | "FinanceViewer"
  | "ProcurementManager"
  | "ProcurementApprover"
  | "ProcurementViewer"
  | "HRAdmin"
  | "HRViewer"
  | "Employee"
  | "DepartmentManager";

type NavChild = {
  label: string;
  href: string;
  roles: RoleName[];
};

type NavLink = {
  kind: "link";
  label: string;
  href: string;
  roles: RoleName[];
  icon: React.ReactNode;
};

type NavGroup = {
  kind: "group";
  label: string;
  roles: RoleName[];
  icon: React.ReactNode;
  children: NavChild[];
};

type NavItem = NavLink | NavGroup;

const DASHBOARD_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </svg>
);

const FINANCE_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <line x1="12" y1="1" x2="12" y2="23" />
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
  </svg>
);

const INVENTORY_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 1 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 23 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </svg>
);

const PROCUREMENT_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 1 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 23 16z" />
    <line x1="12" y1="22" x2="12" y2="12" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
  </svg>
);

const HR_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </svg>
);

const REPORT_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="16" y1="13" x2="8" y2="13" />
    <line x1="16" y1="17" x2="8" y2="17" />
  </svg>
);

const AUDIT_ICON = (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
  </svg>
);

const ALL_ITEMS: NavItem[] = [
  {
    kind: "link",
    label: "Dashboard",
    href: "/dashboard",
    roles: ["Admin", "SuperAdmin", "FinanceAdmin", "ProcurementManager", "HRAdmin"],
    icon: DASHBOARD_ICON,
  },
  {
    kind: "group",
    label: "Finance",
    roles: ["Admin", "FinanceAdmin", "FinanceApprover", "FinanceViewer", "Employee"],
    icon: FINANCE_ICON,
    children: [
      { label: "Chart of Accounts", href: "/finance/accounts", roles: ["Admin", "FinanceAdmin"] },
      { label: "Journal Entries", href: "/finance/journal-entries", roles: ["Admin", "FinanceAdmin", "FinanceApprover", "FinanceViewer"] },
      { label: "Expense Claims", href: "/finance/expense-claims", roles: ["Admin", "FinanceAdmin", "FinanceApprover", "FinanceViewer", "Employee"] },
    ],
  },
  {
    kind: "group",
    label: "Inventory",
    roles: ["Admin", "SuperAdmin", "FinanceAdmin", "ProcurementManager"],
    icon: INVENTORY_ICON,
    children: [
      { label: "Products", href: "/inventory/products", roles: ["Admin", "SuperAdmin", "FinanceAdmin", "ProcurementManager"] },
      { label: "Warehouses", href: "/inventory/warehouses", roles: ["Admin", "SuperAdmin", "FinanceAdmin", "ProcurementManager"] },
      { label: "Stock Levels", href: "/inventory/stock-levels", roles: ["Admin", "SuperAdmin", "FinanceAdmin", "ProcurementManager"] },
      { label: "Stock Movements (+/-)", href: "/inventory/movements", roles: ["Admin", "SuperAdmin", "FinanceAdmin", "ProcurementManager"] },
    ],
  },
  {
    kind: "group",
    label: "Procurement",
    roles: ["Admin", "ProcurementManager", "ProcurementApprover", "ProcurementViewer"],
    icon: PROCUREMENT_ICON,
    children: [
      { label: "Suppliers", href: "/procurement/suppliers", roles: ["Admin", "ProcurementManager", "ProcurementApprover", "ProcurementViewer"] },
      { label: "Purchase Orders", href: "/procurement/purchase-orders", roles: ["Admin", "ProcurementManager", "ProcurementApprover", "ProcurementViewer"] },
      { label: "Categories", href: "/procurement/categories", roles: ["Admin", "ProcurementManager", "ProcurementApprover", "ProcurementViewer"] },
    ],
  },
  {
    kind: "group",
    label: "HR",
    roles: ["Admin", "HRAdmin", "HRViewer", "Employee"],
    icon: HR_ICON,
    children: [
      { label: "Employees", href: "/hr/employees", roles: ["Admin", "HRAdmin", "HRViewer"] },
      { label: "Departments", href: "/hr/departments", roles: ["Admin", "HRAdmin", "HRViewer"] },
      { label: "Leave Requests", href: "/hr/leave-requests", roles: ["Admin", "HRAdmin", "HRViewer", "Employee"] },
    ],
  },
  {
    kind: "group",
    label: "Reports",
    roles: ["Admin", "FinanceAdmin", "FinanceApprover", "FinanceViewer"],
    icon: REPORT_ICON,
    children: [
      { label: "Trial Balance", href: "/reports/trial-balance", roles: ["Admin", "FinanceAdmin", "FinanceApprover", "FinanceViewer"] },
      { label: "Balance Sheet", href: "/reports/balance-sheet", roles: ["Admin", "FinanceAdmin", "FinanceApprover", "FinanceViewer"] },
      { label: "Income Statement", href: "/reports/income-statement", roles: ["Admin", "FinanceAdmin", "FinanceApprover", "FinanceViewer"] },
    ],
  },
  {
    kind: "link",
    label: "Audit Trail",
    href: "/audit",
    roles: ["Admin", "FinanceAdmin"],
    icon: AUDIT_ICON,
  },
];

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [expandedItems, setExpandedItems] = useState<string[]>([]);
  const pathname = usePathname();
  const { user, logout, hasRole } = useAuth();

  // Hide the app sidebar on marketing/auth landing pages so the landing page
  // remains a public marketing surface even when a user session exists.
  const PUBLIC_PATHS = ["/", "/login", "/register", "/_not-found"];
  const basePath = (pathname || "/").split("?")[0];

  const isAdmin = hasRole(["Admin", "SuperAdmin"]);

  const roleVisible = (roles: RoleName[]) => hasRole(roles);
  const isActive = (href: string) => pathname === href.split("?")[0];

  const visibleItems = useMemo(() => {
    const items = ALL_ITEMS.filter((item) => roleVisible(item.roles));
    return items.map((item) => {
      if (item.kind === "link") return item;
      return {
        ...item,
        children: item.children.filter((child) => roleVisible(child.roles)),
      } as NavGroup;
    }).filter((item) => item.kind !== "group" || item.children.length > 0);
  }, [hasRole]);

  // NOTE: the early return MUST stay below all hooks (useState, useMemo) to
  // keep the hook order stable between renders. Returning before useMemo above
  // caused "React error #310: Rendered more hooks than during the previous
  // render" whenever a user logged in (null user -> logged-in user).
  if (!user || PUBLIC_PATHS.includes(basePath)) return null;


  const toggleItem = (label: string) => {
    setExpandedItems((prev) =>
      prev.includes(label) ? prev.filter((item) => item !== label) : [...prev, label]
    );
  };

  const isGroupActive = (group: NavGroup) => group.children.some((child) => isActive(child.href));

  return (
    <>
      <aside className={`sidebar ${collapsed ? "collapsed" : ""} ${expandedItems.length > 0 ? "has-expanded" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-header-top">
            <div className="logo" title="ERP SaaS">
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M9 9h6v6H9z" />
              </svg>
              {!collapsed && <span>ERP SaaS</span>}
            </div>
            <button
              className="sidebar-toggle"
              onClick={() => setCollapsed(!collapsed)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                {collapsed ? <polyline points="9 18 15 12 9 6" /> : <polyline points="15 18 9 12 15 6" />}
              </svg>
            </button>
          </div>
          {!collapsed && (
            <div className="user-info">
              <span className="username">{user.email || "Unknown"}</span>
              <button className="logout-btn" onClick={logout}>Logout</button>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          <ul>
            {visibleItems.map((item) => (
              <li key={item.label}>
                {item.kind === "link" ? (
                  <Link
                    href={item.href}
                    className={`nav-item ${isActive(item.href) ? "active" : ""}`}
                    style={{ paddingLeft: collapsed ? "12px" : "16px" }}
                  >
                    <span className="nav-icon">{item.icon}</span>
                    {!collapsed && <span className="nav-label">{item.label}</span>}
                  </Link>
                ) : (
                  <>
                    <button
                      className={`nav-item parent ${expandedItems.includes(item.label) || isGroupActive(item) ? "expanded" : ""} ${isGroupActive(item) ? "active" : ""}`}
                      onClick={() => toggleItem(item.label)}
                      style={{ paddingLeft: collapsed ? "12px" : "16px" }}
                    >
                      <span className="nav-icon">{item.icon}</span>
                      {!collapsed && <span className="nav-label">{item.label}</span>}
                      {!collapsed && (
                        <svg className={`chevron ${expandedItems.includes(item.label) || isGroupActive(item) ? "rotated" : ""}`} width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      )}
                    </button>
                    {!collapsed && (expandedItems.includes(item.label) || isGroupActive(item)) && (
                      <ul className="submenu">
                        {item.children.map((child) => (
                          <li key={child.label}>
                            <Link href={child.href} className={`submenu-item ${isActive(child.href) ? "active" : ""}`}>
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="sidebar-footer">
          {!collapsed && <div className="version-info"><span>v1.0.0</span></div>}
        </div>
      </aside>

      <style jsx>{`
        .sidebar {
          position: fixed;
          top: 0;
          left: 0;
          width: 260px;
          height: 100vh;
          background: #fff;
          border-right: 1px solid #e5e7eb;
          display: flex;
          flex-direction: column;
          z-index: 1000;
          transition: width 0.3s ease, transform 0.3s ease;
          overflow: hidden;
        }

        .sidebar.collapsed {
          width: 72px;
        }

        .sidebar-header {
          padding: 16px;
          border-bottom: 1px solid #e5e7eb;
          display: flex;
          flex-direction: column;
          gap: 14px;
        }

        .sidebar.collapsed .sidebar-header {
          padding: 16px 8px;
          align-items: center;
        }

        .sidebar-header-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
        }

        .sidebar.collapsed .sidebar-header-top {
          flex-direction: column;
          gap: 12px;
          align-items: center;
          justify-content: center;
        }

        .logo {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 10px;
          color: #1f2933;
        }

        .logo svg {
          color: #2563eb;
          display: block;
          flex-shrink: 0;
        }

        .logo span {
          font-weight: 700;
          font-size: 18px;
          line-height: 1;
          white-space: nowrap;
          overflow: hidden;
        }

        .sidebar.collapsed .logo span {
          display: none;
        }

        .sidebar-toggle {
          width: 32px;
          height: 32px;
          border-radius: 6px;
          border: 1px solid #e5e7eb;
          background: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #6b7280;
          box-shadow: 0 1px 2px rgba(0,0,0,0.05);
          transition: all 0.15s;
          flex-shrink: 0;
        }

        .sidebar-toggle:hover {
          background: #f3f4f6;
          color: #111827;
        }

        .user-info {
          display: flex;
          flex-direction: column;
          gap: 8px;
          width: 100%;
        }

        .sidebar.collapsed .user-info { display: none; }

        .username {
          font-size: 13px;
          color: #6b7280;
          font-weight: 500;
        }

        .logout-btn {
          width: 100%;
          padding: 8px 12px;
          border-radius: 6px;
          border: 1px solid #e5e7eb;
          background: #f9fafb;
          color: #374151;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.15s;
        }

        .logout-btn:hover {
          background: #ef4444;
          border-color: #ef4444;
          color: #fff;
        }

        .sidebar-nav {
          flex: 1;
          overflow-y: auto;
          padding: 12px 8px;
        }

        .sidebar-nav ul {
          list-style: none;
          padding: 0;
          margin: 0;
        }

        .nav-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: 8px;
          color: #374151;
          text-decoration: none;
          font-size: 14px;
          font-weight: 500;
          transition: all 0.15s;
          white-space: nowrap;
          border: none;
          background: none;
          cursor: pointer;
          width: 100%;
          text-align: left;
        }

        .nav-item:hover {
          background: #f3f4f6;
          color: #1f2933;
        }

        .nav-item.active {
          background: #eff6ff;
          color: #2563eb;
        }

        .nav-item.active .nav-icon {
          color: #2563eb;
        }

        .nav-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          width: 20px;
          height: 20px;
          flex-shrink: 0;
          color: #6b7280;
        }

        .nav-label {
          flex: 1;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .sidebar.collapsed .nav-label { display: none; }

        .sidebar.collapsed .nav-item {
          justify-content: center;
          padding: 10px;
        }

        .chevron {
          margin-left: auto;
          color: #9ca3af;
          transition: transform 0.2s;
          flex-shrink: 0;
        }

        .chevron.rotated {
          transform: rotate(90deg);
        }

        .submenu {
          list-style: none;
          padding: 4px 0 4px 40px;
          margin: 0;
          border-left: 2px solid #e5e7eb;
        }

        .submenu-item {
          display: block;
          padding: 8px 12px;
          color: #4b5563;
          text-decoration: none;
          font-size: 13px;
          font-weight: 500;
          border-radius: 6px;
          margin: 2px 8px;
          transition: all 0.15s;
        }

        .submenu-item:hover {
          background: #f3f4f6;
          color: #1f2933;
        }

        .submenu-item.active {
          background: #eff6ff;
          color: #2563eb;
        }

        .sidebar-footer {
          padding: 16px;
          border-top: 1px solid #e5e7eb;
        }

        .version-info {
          font-size: 11px;
          color: #9ca3af;
          text-align: center;
        }

        :global(main) {
          margin-left: 260px;
          transition: margin-left 0.3s ease;
          min-height: 100vh;
        }

        :global(.sidebar.collapsed) ~ :global(main) {
          margin-left: 72px;
        }

        @media (max-width: 1024px) {
          .sidebar {
            transform: translateX(-100%);
          }

          .sidebar:not(.collapsed) {
            transform: translateX(0);
          }

          :global(main) { margin-left: 0; }
          :global(.sidebar.collapsed) ~ :global(main) { margin-left: 0; }
        }
      `}</style>
    </>
  );
}
