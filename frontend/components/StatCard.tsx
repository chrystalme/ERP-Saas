"use client";

import React from "react";

interface StatCardProps {
  title: string;
  value: string | number;
  icon?: React.ReactNode;
  subtitle?: string;
  trend?: {
    direction: "up" | "down" | "neutral";
    value: string;
  };
  color?: "blue" | "green" | "red" | "yellow" | "purple";
}

export function StatCard({
  title,
  value,
  icon,
  subtitle,
  trend,
  color = "blue",
}: StatCardProps) {
  return (
    <div className={`stat-card card-${color}`}>
      <div className="stat-header">
        <span className="stat-title">{title}</span>
        {icon && <div className="stat-icon">{icon}</div>}
      </div>
      <div className="stat-value">{value}</div>
      {(trend || subtitle) && (
        <div className="stat-footer">
          {trend && (
            <span className={`trend-badge trend-${trend.direction}`}>
              {trend.direction === "up" && "↑ "}
              {trend.direction === "down" && "↓ "}
              {trend.direction === "neutral" && "• "}
              {trend.value}
            </span>
          )}
          {subtitle && <span className="stat-subtitle">{subtitle}</span>}
        </div>
      )}

      <style jsx>{`
        .stat-card {
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          padding: 20px;
          display: flex;
          flex-direction: column;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
          transition: transform 0.15s, box-shadow 0.15s;
        }

        .stat-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.08);
        }

        .stat-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 8px;
        }

        .stat-title {
          font-size: 13px;
          font-weight: 500;
          color: #6b7280;
          text-transform: uppercase;
          letter-spacing: 0.04em;
        }

        .stat-icon {
          width: 36px;
          height: 36px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .card-blue .stat-icon {
          background: #eff6ff;
          color: #2563eb;
        }
        .card-green .stat-icon {
          background: #ecfdf5;
          color: #059669;
        }
        .card-red .stat-icon {
          background: #fef2f2;
          color: #dc2626;
        }
        .card-yellow .stat-icon {
          background: #fffbeb;
          color: #d97706;
        }
        .card-purple .stat-icon {
          background: #f5f3ff;
          color: #7c3aed;
        }

        .stat-value {
          font-size: 26px;
          font-weight: 700;
          color: #111827;
          line-height: 1.2;
        }

        .stat-footer {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-top: 12px;
          font-size: 12px;
        }

        .trend-badge {
          display: inline-flex;
          align-items: center;
          padding: 2px 6px;
          border-radius: 4px;
          font-weight: 600;
        }

        .trend-up {
          background: #d1fae5;
          color: #065f46;
        }

        .trend-down {
          background: #fee2e2;
          color: #991b1b;
        }

        .trend-neutral {
          background: #f3f4f6;
          color: #4b5563;
        }

        .stat-subtitle {
          color: #6b7280;
        }
      `}</style>
    </div>
  );
}
