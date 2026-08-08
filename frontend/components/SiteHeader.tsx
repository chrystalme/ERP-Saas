"use client";

import { usePathname } from "next/navigation";

/**
 * Global marketing header. Hidden on public/auth pages (landing, login,
 * register) where the page provides its own brand; shown on the app pages
 * that carry a top brand bar.
 */
export function SiteHeader() {
  const pathname = usePathname();
  const PUBLIC_PATHS = ["/", "/login", "/register", "/_not-found"];
  const basePath = (pathname || "/").split("?")[0];
  if (PUBLIC_PATHS.includes(basePath)) return null;

  return (
    <header className="site-header">
      <div className="site-brand">
        <svg
          width="32"
          height="32"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M9 9h6v6H9z" />
        </svg>
        <span>ERP SaaS</span>
      </div>
    </header>
  );
}
