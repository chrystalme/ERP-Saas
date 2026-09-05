"use client";

import React, { useState, useEffect, useRef } from "react";
import { notificationApi, NotificationItem } from "@/lib/api";

export function NotificationBell() {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchUnreadCount = async () => {
    try {
      const res = await notificationApi.unreadCount();
      setUnreadCount(res.data.count);
    } catch {
      // ignore
    }
  };

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const res = await notificationApi.list(20);
      setNotifications(res.data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOpen) {
      fetchNotifications();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkRead = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await notificationApi.markRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // ignore
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  };

  return (
    <div className="notification-bell-container" ref={dropdownRef}>
      <button
        className="bell-button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="View notifications"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
          <path d="M13.73 21a2 2 0 0 1-3.46 0" />
        </svg>
        {unreadCount > 0 && (
          <span className="badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
        )}
      </button>

      {isOpen && (
        <div className="notifications-dropdown">
          <div className="dropdown-header">
            <span className="header-title">Notifications</span>
            {unreadCount > 0 && (
              <button className="mark-all-btn" onClick={handleMarkAllRead}>
                Mark all read
              </button>
            )}
          </div>

          <div className="dropdown-body">
            {loading && notifications.length === 0 ? (
              <div className="empty-message">Loading notifications...</div>
            ) : notifications.length === 0 ? (
              <div className="empty-message">No notifications yet</div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`notification-item ${!item.isRead ? "unread" : ""}`}
                >
                  <div className={`type-dot dot-${(item.severity || "info").toLowerCase()}`} />
                  <div className="item-content">
                    <div className="item-title-row">
                      <span className="item-title">{item.title}</span>
                      <span className="item-time">
                        {new Date(item.createdAt).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <p className="item-message">{item.message}</p>
                  </div>
                  {!item.isRead && (
                    <button
                      className="check-btn"
                      onClick={(e) => handleMarkRead(item.id, e)}
                      title="Mark as read"
                    >
                      ✓
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      <style jsx>{`
        .notification-bell-container {
          position: relative;
          display: inline-block;
        }

        .bell-button {
          position: relative;
          background: transparent;
          border: none;
          color: #4b5563;
          padding: 8px;
          border-radius: 8px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s;
        }

        .bell-button:hover {
          background: #f3f4f6;
          color: #111827;
        }

        .badge {
          position: absolute;
          top: 2px;
          right: 2px;
          background: #ef4444;
          color: #ffffff;
          font-size: 10px;
          font-weight: 700;
          height: 16px;
          min-width: 16px;
          padding: 0 4px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 0 0 2px #ffffff;
        }

        .notifications-dropdown {
          position: absolute;
          top: 100%;
          right: 0;
          margin-top: 8px;
          width: 360px;
          background: #ffffff;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
          z-index: 1050;
          overflow: hidden;
          animation: dropDown 0.15s ease-out;
        }

        .dropdown-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          border-bottom: 1px solid #e5e7eb;
          background: #fafafa;
        }

        .header-title {
          font-size: 14px;
          font-weight: 600;
          color: #111827;
        }

        .mark-all-btn {
          background: transparent;
          border: none;
          color: #2563eb;
          font-size: 12px;
          font-weight: 500;
          cursor: pointer;
          padding: 0;
        }

        .mark-all-btn:hover {
          text-decoration: underline;
        }

        .dropdown-body {
          max-height: 380px;
          overflow-y: auto;
        }

        .empty-message {
          padding: 32px 16px;
          text-align: center;
          font-size: 13px;
          color: #9ca3af;
        }

        .notification-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 12px 16px;
          border-bottom: 1px solid #f3f4f6;
          transition: background 0.1s;
        }

        .notification-item:last-child {
          border-bottom: none;
        }

        .notification-item:hover {
          background: #f9fafb;
        }

        .notification-item.unread {
          background: #f0fdf4;
        }

        .type-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          margin-top: 6px;
          flex-shrink: 0;
        }

        .dot-warning {
          background: #f59e0b;
        }
        .dot-critical {
          background: #ef4444;
        }
        .dot-info {
          background: #3b82f6;
        }
        .dot-success {
          background: #10b981;
        }

        .item-content {
          flex: 1;
        }

        .item-title-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 2px;
        }

        .item-title {
          font-size: 13px;
          font-weight: 600;
          color: #1f2937;
        }

        .item-time {
          font-size: 11px;
          color: #9ca3af;
        }

        .item-message {
          font-size: 12px;
          color: #4b5563;
          margin: 0;
          line-height: 1.4;
        }

        .check-btn {
          background: transparent;
          border: 1px solid #d1d5db;
          color: #6b7280;
          border-radius: 50%;
          width: 20px;
          height: 20px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 11px;
          cursor: pointer;
          flex-shrink: 0;
          margin-top: 4px;
        }

        .check-btn:hover {
          background: #2563eb;
          border-color: #2563eb;
          color: #ffffff;
        }

        @keyframes dropDown {
          from {
            transform: translateY(-8px);
            opacity: 0;
          }
          to {
            transform: translateY(0);
            opacity: 1;
          }
        }
      `}</style>
    </div>
  );
}
