"use client";

import React from "react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function EmptyState({ icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="empty-state">
      <div className="empty-icon">{icon || "📦"}</div>
      <h4 className="empty-title">{title}</h4>
      {description && <p className="empty-desc">{description}</p>}
      {action && (
        <button className="empty-action-btn" onClick={action.onClick}>
          {action.label}
        </button>
      )}

      <style jsx>{`
        .empty-state {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 48px 24px;
          text-align: center;
          background: #ffffff;
          border-radius: 12px;
          border: 1px dashed #d1d5db;
        }

        .empty-icon {
          font-size: 36px;
          margin-bottom: 12px;
          color: #9ca3af;
        }

        .empty-title {
          font-size: 16px;
          font-weight: 600;
          color: #374151;
          margin: 0 0 6px 0;
        }

        .empty-desc {
          font-size: 14px;
          color: #6b7280;
          margin: 0 0 16px 0;
          max-width: 320px;
        }

        .empty-action-btn {
          padding: 8px 16px;
          background: #2563eb;
          color: #ffffff;
          border: none;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 500;
          cursor: pointer;
          transition: background 0.15s;
        }

        .empty-action-btn:hover {
          background: #1d4ed8;
        }
      `}</style>
    </div>
  );
}
