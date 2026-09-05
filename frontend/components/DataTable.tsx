"use client";

import { useState, useMemo } from "react";

export interface Column<T> {
  header: string;
  accessor: keyof T | ((row: T) => React.ReactNode);
  sortable?: boolean;
  className?: string;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  searchPlaceholder?: string;
  emptyMessage?: string;
  pageSize?: number;
}

export function DataTable<T extends Record<string, any>>({
  columns,
  data,
  loading = false,
  searchPlaceholder = "Search...",
  emptyMessage = "No data found",
  pageSize: defaultPageSize = 10,
}: DataTableProps<T>) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");

  const getValue = (row: T, col: Column<T>): string => {
    if (typeof col.accessor === "function") {
      const v = col.accessor(row);
      return String(v ?? "");
    }
    return String(row[col.accessor] ?? "");
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return data;
    const q = search.toLowerCase();
    return data.filter((row) =>
      columns.some((col) => getValue(row, col).toLowerCase().includes(q))
    );
  }, [data, search, columns]);

  const sorted = useMemo(() => {
    if (sortCol === null) return filtered;
    const col = columns[sortCol];
    return [...filtered].sort((a, b) => {
      const va = getValue(a, col);
      const vb = getValue(b, col);
      const cmp = va.localeCompare(vb, undefined, { numeric: true });
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortCol, sortDir, columns]);

  const totalPages = Math.ceil(sorted.length / pageSize);
  const paged = sorted.slice(page * pageSize, (page + 1) * pageSize);

  const handleSort = (i: number) => {
    if (!columns[i].sortable) return;
    if (sortCol === i) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortCol(i); setSortDir("asc"); }
  };

  return (
    <div className="dt-wrapper">
      <div className="dt-toolbar">
        <input
          className="dt-search"
          type="text"
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(0); }}
        />
        <span className="dt-count">{sorted.length} records</span>
      </div>

      <div className="dt-table-wrap">
        <table className="dt-table">
          <thead>
            <tr>
              {columns.map((col, i) => (
                <th
                  key={i}
                  onClick={() => handleSort(i)}
                  className={`${col.sortable ? "sortable" : ""} ${col.className || ""}`}
                >
                  {col.header}
                  {sortCol === i && <span className="sort-icon">{sortDir === "asc" ? " ↑" : " ↓"}</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={columns.length} className="dt-loading">Loading...</td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={columns.length} className="dt-empty">{emptyMessage}</td></tr>
            ) : (
              paged.map((row, ri) => (
                <tr key={ri}>
                  {columns.map((col, ci) => (
                    <td key={ci} className={col.className || ""}>
                      {typeof col.accessor === "function" ? col.accessor(row) : String(row[col.accessor] ?? "")}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="dt-pagination">
          <button disabled={page === 0} onClick={() => setPage(page - 1)}>← Prev</button>
          <span>Page {page + 1} of {totalPages}</span>
          <button disabled={page >= totalPages - 1} onClick={() => setPage(page + 1)}>Next →</button>
          <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}>
            {[10, 25, 50].map((n) => <option key={n} value={n}>{n} / page</option>)}
          </select>
        </div>
      )}

      <style jsx>{`
        .dt-wrapper { background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; }
        .dt-toolbar { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #e5e7eb; gap: 12px; }
        .dt-search { padding: 8px 12px; border: 1px solid #e5e7eb; border-radius: 8px; font-size: 14px; width: 280px; outline: none; }
        .dt-search:focus { border-color: #2563eb; box-shadow: 0 0 0 3px rgba(37,99,235,0.1); }
        .dt-count { font-size: 13px; color: #6b7280; white-space: nowrap; }
        .dt-table-wrap { overflow-x: auto; }
        .dt-table { width: 100%; border-collapse: collapse; }
        .dt-table th { padding: 10px 16px; text-align: left; font-size: 12px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; background: #f9fafb; border-bottom: 1px solid #e5e7eb; white-space: nowrap; }
        .dt-table th.sortable { cursor: pointer; user-select: none; }
        .dt-table th.sortable:hover { color: #2563eb; }
        .sort-icon { color: #2563eb; }
        .dt-table td { padding: 10px 16px; font-size: 14px; color: #374151; border-bottom: 1px solid #f3f4f6; }
        .dt-table tbody tr:hover { background: #f9fafb; }
        .dt-loading, .dt-empty { text-align: center; padding: 40px 16px !important; color: #9ca3af; font-size: 14px; }
        .dt-pagination { display: flex; align-items: center; justify-content: center; gap: 12px; padding: 12px 16px; border-top: 1px solid #e5e7eb; }
        .dt-pagination button { padding: 6px 14px; border: 1px solid #e5e7eb; border-radius: 6px; background: #fff; font-size: 13px; cursor: pointer; color: #374151; }
        .dt-pagination button:hover:not(:disabled) { background: #f3f4f6; }
        .dt-pagination button:disabled { opacity: 0.4; cursor: default; }
        .dt-pagination span { font-size: 13px; color: #6b7280; }
        .dt-pagination select { padding: 6px 8px; border: 1px solid #e5e7eb; border-radius: 6px; font-size: 13px; }
      `}</style>
    </div>
  );
}
