import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="landing">
      {/* Top navigation */}
      <header className="lp-nav">
        <div className="lp-nav-inner">
          <div className="lp-brand">
            <span className="lp-logo">◆</span>
            <span>ERP SaaS</span>
          </div>
          <nav className="lp-links">
            <a href="#features">Features</a>
            <a href="#modules">Modules</a>
            <a href="#stats">Why us</a>
          </nav>
          <div className="lp-nav-cta">
            <Link href="/login" className="lp-btn lp-btn-ghost">Sign in</Link>
            <Link href="/register" className="lp-btn lp-btn-primary">Get started</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero">
        <div className="lp-hero-inner">
          <div className="lp-hero-badge">✨ All-in-one business operations</div>
          <h1 className="lp-title">
            Run your entire company from <span className="lp-accent">one platform</span>
          </h1>
          <p className="lp-subtitle">
            Finance, inventory, procurement, and HR — unified, real-time, and built for
            scale. ERP SaaS gives every team a single source of truth.
          </p>
          <div className="lp-hero-actions">
            <Link href="/register" className="lp-btn lp-btn-primary lp-btn-lg">Start free</Link>
            <Link href="/dashboard" className="lp-btn lp-btn-ghost lp-btn-lg">View live dashboard</Link>
          </div>
          <div className="lp-hero-note">No credit card required · 18 months of demo data included</div>
        </div>
      </section>

      {/* Stats strip */}
      <section className="lp-stats" id="stats">
        <div className="lp-stats-inner">
          <div className="lp-stat">
            <div className="lp-stat-value">1,100+</div>
            <div className="lp-stat-label">Seeded records</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-value">4</div>
            <div className="lp-stat-label">Core modules</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-value">18</div>
            <div className="lp-stat-label">Months of history</div>
          </div>
          <div className="lp-stat">
            <div className="lp-stat-value">99.9%</div>
            <div className="lp-stat-label">Uptime target</div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="lp-section" id="features">
        <div className="lp-section-inner">
          <h2 className="lp-section-title">Everything your business needs</h2>
          <p className="lp-section-sub">
            Purpose-built modules that talk to each other — no spreadsheets, no silos.
          </p>
          <div className="lp-feature-grid">
            <div className="lp-feature">
              <div className="lp-feature-icon" style={{ background: "#eff6ff", color: "#2563eb" }}>💰</div>
              <h3>Finance</h3>
              <p>Double-entry ledger, journal entries, and a live revenue vs expense view across 18 months.</p>
            </div>
            <div className="lp-feature">
              <div className="lp-feature-icon" style={{ background: "#ecfdf5", color: "#10b981" }}>📦</div>
              <h3>Inventory</h3>
              <p>Products, warehouses, and stock movements tracked in real time across locations.</p>
            </div>
            <div className="lp-feature">
              <div className="lp-feature-icon" style={{ background: "#fffbeb", color: "#f59e0b" }}>🤝</div>
              <h3>Procurement</h3>
              <p>Suppliers and purchase orders with a full Draft → Approved → Received lifecycle.</p>
            </div>
            <div className="lp-feature">
              <div className="lp-feature-icon" style={{ background: "#f5f3ff", color: "#8b5cf6" }}>👥</div>
              <h3>HR</h3>
              <p>Departments, employees, leave requests, and automated payroll runs.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Modules breakdown */}
      <section className="lp-section lp-section-alt" id="modules">
        <div className="lp-section-inner">
          <h2 className="lp-section-title">One dashboard, total clarity</h2>
          <p className="lp-section-sub">
            Your command center aggregates KPIs from every module into a single, glanceable view.
          </p>
          <div className="lp-modules">
            <div className="lp-module">
              <span className="lp-module-kpi">20</span>
              <span className="lp-module-label">Accounts</span>
            </div>
            <div className="lp-module">
              <span className="lp-module-kpi">120</span>
              <span className="lp-module-label">Products</span>
            </div>
            <div className="lp-module">
              <span className="lp-module-kpi">40</span>
              <span className="lp-module-label">Suppliers</span>
            </div>
            <div className="lp-module">
              <span className="lp-module-kpi">80</span>
              <span className="lp-module-label">Employees</span>
            </div>
            <div className="lp-module">
              <span className="lp-module-kpi">150</span>
              <span className="lp-module-label">Purchase orders</span>
            </div>
            <div className="lp-module">
              <span className="lp-module-kpi">120</span>
              <span className="lp-module-label">Leave requests</span>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta">
        <div className="lp-cta-inner">
          <h2>Ready to see it in action?</h2>
          <p>Spin up the full stack locally or in Docker and explore a live, data-rich dashboard in seconds.</p>
          <Link href="/register" className="lp-btn lp-btn-primary lp-btn-lg">Create your workspace</Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <span className="lp-logo">◆ ERP SaaS</span>
          <span className="lp-footer-muted">© {new Date().getFullYear()} ERP SaaS. All rights reserved.</span>
        </div>
      </footer>

      <style>{`
        .landing { font-family: system-ui, -apple-system, sans-serif; color: #1f2933; }
        .lp-nav {
          background: #1f2933;
          color: #fff;
          position: sticky;
          top: 0;
          z-index: 50;
        }
        .lp-nav-inner {
          max-width: 1200px;
          margin: 0 auto;
          padding: 14px 24px;
          display: flex;
          align-items: center;
          gap: 24px;
        }
        .lp-brand { font-weight: 700; font-size: 18px; display: flex; align-items: center; gap: 8px; }
        .lp-logo { color: #3b82f6; }
        .lp-links { display: flex; gap: 22px; margin-left: 12px; }
        .lp-links a { color: #cbd5e1; font-size: 14px; text-decoration: none; }
        .lp-links a:hover { color: #fff; }
        .lp-nav-cta { margin-left: auto; display: flex; gap: 10px; }
        .lp-btn {
          display: inline-block;
          padding: 8px 16px;
          border-radius: 8px;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          transition: background 0.15s, transform 0.1s;
        }
        .lp-btn-primary { background: #2563eb; color: #fff; }
        .lp-btn-primary:hover { background: #1d4ed8; }
        .lp-btn-ghost { background: transparent; color: #fff; border: 1px solid #475569; }
        .lp-btn-ghost:hover { background: #334155; }
        .lp-btn-lg { padding: 12px 24px; font-size: 15px; }

        .lp-hero {
          background: linear-gradient(135deg, #1f2933 0%, #111827 100%);
          color: #fff;
          padding: 72px 24px 88px;
        }
        .lp-hero-inner { max-width: 820px; margin: 0 auto; text-align: center; }
        .lp-hero-badge {
          display: inline-block;
          background: rgba(59,130,246,0.15);
          color: #93c5fd;
          border: 1px solid rgba(59,130,246,0.3);
          padding: 6px 14px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 24px;
        }
        .lp-title { font-size: 48px; line-height: 1.1; font-weight: 800; margin: 0 0 18px; letter-spacing: -0.02em; }
        .lp-accent { color: #60a5fa; }
        .lp-subtitle { font-size: 18px; line-height: 1.6; color: #cbd5e1; max-width: 620px; margin: 0 auto 32px; }
        .lp-hero-actions { display: flex; gap: 14px; justify-content: center; flex-wrap: wrap; }
        .lp-hero-note { margin-top: 18px; font-size: 13px; color: #94a3b8; }

        .lp-stats { background: #fff; border-bottom: 1px solid #e5e7eb; }
        .lp-stats-inner {
          max-width: 1000px; margin: 0 auto; padding: 32px 24px;
          display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px;
        }
        .lp-stat { text-align: center; }
        .lp-stat-value { font-size: 34px; font-weight: 800; color: #2563eb; line-height: 1; }
        .lp-stat-label { font-size: 13px; color: #64748b; margin-top: 6px; text-transform: uppercase; letter-spacing: 0.04em; }

        .lp-section { padding: 72px 24px; }
        .lp-section-alt { background: #f8fafc; }
        .lp-section-inner { max-width: 1100px; margin: 0 auto; }
        .lp-section-title { font-size: 32px; font-weight: 800; text-align: center; margin: 0 0 10px; letter-spacing: -0.02em; }
        .lp-section-sub { text-align: center; color: #64748b; font-size: 16px; max-width: 560px; margin: 0 auto 44px; }

        .lp-feature-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 20px; }
        .lp-feature {
          background: #fff; border: 1px solid #e5e7eb; border-radius: 14px; padding: 28px 24px;
          box-shadow: 0 1px 3px rgba(0,0,0,0.04); transition: box-shadow 0.2s, transform 0.2s;
        }
        .lp-feature:hover { box-shadow: 0 8px 24px rgba(0,0,0,0.08); transform: translateY(-2px); }
        .lp-feature-icon {
          width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center;
          font-size: 22px; margin-bottom: 16px;
        }
        .lp-feature h3 { font-size: 18px; margin: 0 0 8px; }
        .lp-feature p { font-size: 14px; color: #64748b; line-height: 1.55; margin: 0; }

        .lp-modules { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 16px; }
        .lp-module {
          background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; padding: 24px 16px; text-align: center;
        }
        .lp-module-kpi { display: block; font-size: 30px; font-weight: 800; color: #1f2933; }
        .lp-module-label { font-size: 13px; color: #64748b; }

        .lp-cta { background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #fff; padding: 72px 24px; text-align: center; }
        .lp-cta h2 { font-size: 32px; font-weight: 800; margin: 0 0 12px; }
        .lp-cta p { font-size: 17px; color: #dbeafe; max-width: 520px; margin: 0 auto 28px; }

        .lp-footer { background: #111827; color: #94a3b8; padding: 28px 24px; }
        .lp-footer-inner { max-width: 1100px; margin: 0 auto; display: flex; justify-content: space-between; align-items: center; font-size: 14px; }
        .lp-footer .lp-logo { color: #60a5fa; font-weight: 700; }
        .lp-footer-muted { color: #64748b; }

        @media (max-width: 720px) {
          .lp-title { font-size: 34px; }
          .lp-stats-inner { grid-template-columns: repeat(2, 1fr); }
          .lp-links { display: none; }
        }
      `}</style>
    </div>
  );
}