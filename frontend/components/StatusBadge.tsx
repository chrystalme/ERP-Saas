"use client";

import React from "react";

interface StatusBadgeProps {
  status: string | number;
  size?: "sm" | "md";
}

export function StatusBadge({ status, size = "md" }: StatusBadgeProps) {
  const statusStr = String(status || "").trim();
  const lower = statusStr.toLowerCase();

  let variant = "gray";

  if (["approved", "posted", "received", "active", "in stock", "paid", "1"].includes(lower)) {
    variant = "green";
  } else if (["rejected", "cancelled", "out of stock", "critical", "danger"].includes(lower)) {
    variant = "red";
  } else if (["pending", "low stock", "warning", "submitted"].includes(lower)) {
    variant = "yellow";
  } else if (["draft", "0", "transfer", "info"].includes(lower)) {
    variant = "blue";
  } else if (["slow moving", "issue"].includes(lower)) {
    variant = "purple";
  }

  return (
    <span className={`status-badge badge-${variant} size-${size}`}>
      {statusStr || "—"}

      <style jsx>{`
        .status-badge {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          font-weight: 500;
          border-radius: 9999px;
          white-space: nowrap;
        }

        .size-sm {
          padding: 2px 8px;
          font-size: 11px;
        }

        .size-md {
          padding: 4px 10px;
          font-size: 12px;
        }

        .badge-green {
          background-color: #d1fae5;
          color: #065f46;
        }

        .badge-red {
          background-color: #fee2e2;
          color: #991b1b;
        }

        .badge-yellow {
          background-color: #fef3c7;
          color: #92400e;
        }

        .badge-blue {
          background-color: #dbeafe;
          color: #1e40af;
        }

        .badge-purple {
          background-color: #f3e8ff;
          color: #6b21a8;
        }

        .badge-gray {
          background-color: #f3f4f6;
          color: #374151;
        }
      `}</style>
    </span>
  );
}
