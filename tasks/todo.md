# Plan: Detailed Graphics-Rich Dashboard

## Goal
Rebuild `/dashboard` into a detailed, graphics-rich ERP dashboard (KPI stat cards,
charts, recent-activity tables) consistent with the reference image style, fed by
REAL backend data — no fake data in the UI.

## Key constraint discovered
The backend currently exposes almost no aggregatable reads:
- Finance: GET /api/finance/accounts, GET /api/finance/journal-entries/posted (seed has accounts but NO journal entries)
- Inventory: no list/read endpoints (only create/adjust/transfer/stock-by-id)
- Procurement: GET /api/procurement/purchase-orders?status=... (no list-all)
- HR: no list/read endpoints at all
Seed data is minimal: 5 accounts, 1 product, 1 warehouse, 1 supplier, 1 dept, 1 employee, 1 leave req.

So charts need data that doesn't exist yet. Two sub-tasks below fix that at the source.

## Approach (hybrid: real backend summary + rich UI)

### Step 1 — New backend dashboard summary endpoint (real data)
- Add `DashboardController` at `api/dashboard` with `GET /api/dashboard/summary`.
- Returns: KPIs (accountCount, productCount, supplierCount, employeeCount, openPOCount,
  inventoryValue placeholder) + series (monthly revenue/expense from journal entries if present,
  expense breakdown by account type, module activity counts).
- Computed via existing repositories. Needs list/read methods:
  - FinanceService: already has ListAccountsAsync / ListPostedEntriesAsync.
  - InventoryService: ADD ListProductsAsync, ListWarehousesAsync (cheap, read from repo).
  - ProcurementService: ADD ListSuppliersAsync, ListPurchaseOrdersAsync.
  - HrService: ADD ListDepartmentsAsync, ListEmployeesAsync, ListLeaveRequestsAsync.
- These are read-only additions, minimal-impact, follow existing patterns.

### Step 2 — Seed demonstrative time-series + records so charts render
- Extend SeedData to add: a few products (3-4), 2 warehouses, 2-3 suppliers,
  2-3 employees, a department or two, and ~6 monthly journal entries (revenue/expense)
  so the revenue-vs-expense line chart and expense donut have real data.
- Idempotent (guards already exist). Re-run via API startup.

### Step 3 — Frontend: add charting lib + rebuild dashboard
- Add `recharts` to frontend deps (npm install recharts).
- New layout: sidebar (reuse Nav concept) + top KPI cards row + chart grid
  (area chart revenue vs expense, donut expense breakdown, bar module activity,
  line stock/inventory trend) + recent activity table.
- Fetch real data from `/api/dashboard/summary` via existing axios proxy (api.ts).
- Add `"use client"` (already present on dashboard). Keep dark-on-light readable
  style per design prefs (text-gray-900/700, primary blue).

### Step 4 — Verify end-to-end
- Restart API, confirm /api/dashboard/summary returns 200 + real JSON.
- Restart frontend, confirm /dashboard renders 200 with charts populated.
- Screenshot not possible (no vision provider) — verify via HTTP 200 + JSON shape.

## Open decision for user
- Chart lib: Recharts (recommended) vs Chart.js vs plain SVG.
- Scope: full real-data approach (above) vs quick UI-only with mock data.

## Files touched
- src/ErpSaaSApplication/*/Services: add List* methods
- src/ErpSaaSPersistence/*/Repositories: ensure GetAll/List exist
- src/ErpSaaSPersistence/SeedData.cs: extend seed
- src/ErpSaaSApi/Controllers/DashboardController.cs: NEW
- frontend/package.json: +recharts
- frontend/app/dashboard/page.tsx: rebuild
- frontend/app/globals.css: dashboard styles
- frontend/components/Nav.tsx or new Sidebar: layout
