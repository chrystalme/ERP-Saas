"use client";

import { usePathname } from "next/navigation";
import { NotificationBell } from "@/components/NotificationBell";

export function SiteHeader() {
  const pathname = usePathname();
  const PUBLIC_PATHS = ["/", "/login", "/register", "/_not-found"];
  const basePath = (pathname || "/").split("?")[0];
  if (PUBLIC_PATHS.includes(basePath)) return null;

  return (
    <header className="site-header-bar">
      <div className="header-left">
        <div className="site-brand">
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="2" />
            <path d="M9 9h6v6H9z" />
          </svg>
          <span className="brand-text">ERP SaaS</span>
        </div>
      </div>

      <div className="header-right">
        <NotificationBell />
      </div>

      <style jsx>{`
        .site-header-bar {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 28px;
          background: #ffffff;
          border-bottom: 1px solid #e5e7eb;
          position: sticky;
          top: 0;
          z-index: 100;
          margin-left: 260px;
          transition: margin-left 0.3s ease;
        }

        :global(.sidebar.collapsed) ~ :global(main) .site-header-bar,
        :global(.sidebar.collapsed) ~ .site-header-bar {
          margin-left: 72px;
        }

        .header-left {
          display: flex;
          align-items: center;
        }

        .site-brand {
          display: flex;
          flex-direction: row;
          align-items: center;
          gap: 10px;
          color: #111827;
          font-weight: 700;
          font-size: 18px;
          line-height: 1;
        }

        .site-brand svg {
          color: #2563eb;
          display: block;
          flex-shrink: 0;
        }

        .brand-text {
          line-height: 1;
          display: inline-block;
        }

        .header-right {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        @media (max-width: 1024px) {
          .site-header-bar {
            margin-left: 0 !important;
          }
        }
      `}</style>
    </header>
  );
}
