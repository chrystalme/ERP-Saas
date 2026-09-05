'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAuthState } from '@/components/AuthProvider';

export default function LandingPage() {
  const router = useRouter();
  const { user, loading } = useAuthState();
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    if (!loading && user) {
      router.replace('/dashboard');
    }
  }, [loading, router, user]);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Intersection observer for scroll animations. Adds the `is-visible` class
  // that CSS uses to fade content in. Any element already in the viewport is
  // revealed immediately so the page is never blank even before a scroll.
  useEffect(() => {
    const revealAll = () =>
      document.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-visible'));

    if (typeof IntersectionObserver === 'undefined') {
      revealAll();
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -60px 0px' },
    );

    const elements = document.querySelectorAll('[data-reveal]');
    elements.forEach(el => observer.observe(el));

    // Safety net: reveal anything already on screen immediately (e.g. hero).
    const revealVisible = () => {
      elements.forEach(el => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight && rect.bottom > 0) {
          el.classList.add('is-visible');
          observer.unobserve(el);
        }
      });
    };
    revealVisible();
    requestAnimationFrame(revealVisible);

    return () => observer.disconnect();
  }, []);

  const moduleData = [
    {
      key: 'finance',
      label: 'Finance',
      description:
        'Double-entry ledger, multi-currency journal entries, automated reconciliations, and real-time P&L visibility.',
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
          <path d="M7 12l3 3 5-5" />
        </svg>
      ),
      accent: '#2563eb',
      bg: 'rgba(37, 99, 235, 0.08)',
      border: 'rgba(37, 99, 235, 0.2)',
      features: [
        'Chart of Accounts',
        'Journal Entries',
        'Expense Claims',
        'Multi-currency',
      ],
      href: '/finance',
    },
    {
      key: 'inventory',
      label: 'Inventory',
      description:
        'Products, warehouses, stock levels, movements, and reorder points — all tracked in real time across locations.',
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 1 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 23 16z" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
          <line x1="12" y1="22.08" x2="12" y2="12" />
        </svg>
      ),
      accent: '#10b981',
      bg: 'rgba(16, 185, 129, 0.08)',
      border: 'rgba(16, 185, 129, 0.2)',
      features: [
        'Products & SKUs',
        'Multi-warehouse',
        'Stock Movements',
        'Reorder Alerts',
      ],
      href: '/inventory',
    },
    {
      key: 'procurement',
      label: 'Procurement',
      description:
        'Suppliers, purchase orders, approval workflows, and receiving — from requisition to invoice matching.',
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 1 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 23 16z" />
          <line x1="12" y1="22" x2="12" y2="12" />
          <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        </svg>
      ),
      accent: '#f59e0b',
      bg: 'rgba(245, 158, 11, 0.08)',
      border: 'rgba(245, 158, 11, 0.2)',
      features: [
        'Supplier Portal',
        'Purchase Orders',
        'Approvals',
        '3-way Matching',
      ],
      href: '/procurement',
    },
    {
      key: 'hr',
      label: 'Human Resources',
      description:
        'Departments, employees, leave management, expense claims, and payroll — all connected to finance.',
      icon: (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      ),
      accent: '#8b5cf6',
      bg: 'rgba(139, 92, 246, 0.08)',
      border: 'rgba(139, 92, 246, 0.2)',
      features: [
        'Employee Directory',
        'Leave Requests',
        'Expense Claims',
        'Payroll',
      ],
      href: '/hr',
    },
  ];

  return (
    <div className="landing">
      {/* Animated background */}
      <div className="bg-ambient" aria-hidden="true">
        <div
          className="orb orb-1"
          style={{
            transform: `translate(${scrollY * 0.15}px, ${scrollY * -0.08}px)`,
          }}
        />
        <div
          className="orb orb-2"
          style={{
            transform: `translate(${scrollY * -0.1}px, ${scrollY * 0.12}px)`,
          }}
        />
        <div
          className="orb orb-3"
          style={{
            transform: `translate(${scrollY * 0.05}px, ${scrollY * -0.15}px)`,
          }}
        />
        <div className="grid-overlay" />
      </div>

      {/* Navigation */}
      <header className={`lp-nav ${scrollY > 20 ? "scrolled" : ""}`}>
        <div className="lp-nav-inner">
          <div className="lp-brand-wrapper">
            <Link href="/" className="lp-brand" aria-label="ERP SaaS Home">
              <span className="lp-logo" aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none" width="32" height="32">
                  <rect
                    x="4"
                    y="4"
                    width="24"
                    height="24"
                    rx="6"
                    stroke="currentColor"
                    strokeWidth="2"
                  />
                  <path d="M10 10h12v12H10z" fill="currentColor" />
                  <path d="M13 13h6v6H13z" fill="#1f2933" />
                </svg>
              </span>
              <span className="lp-brand-text">ERP SaaS</span>
            </Link>
          </div>
          <nav className="lp-links" aria-label="Main navigation">
            <a href="/finance">Finance</a>
            <a href="/inventory">Inventory</a>
            <a href="/procurement">Procurement</a>
            <a href="/hr">Human Resources</a>
          </nav>
          <div className="lp-nav-cta">
            <Link href="/login" className="lp-btn lp-btn-ghost">
              Log in
            </Link>
            <Link href="/register" className="lp-btn lp-btn-primary">
              Register
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="lp-hero" data-reveal id="hero">
        <div className="lp-hero-inner">
          <div className="lp-hero-badge">Unified operations platform</div>
          <h1 className="lp-title">
            Run your business on
            <br />
            <span className="lp-accent">one connected system</span>
          </h1>
          <p className="lp-subtitle">
            Finance, inventory, procurement, and HR — purpose-built modules that
            share data, workflows, and a single source of truth. No more
            spreadsheets. No more silos.
          </p>
          <div className="lp-hero-actions">
            <Link href="/register" className="lp-btn lp-btn-primary lp-btn-lg">
              Start free trial
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ marginLeft: 8, transition: 'transform 0.2s' }}
              >
                <path d="M5 12h14M12 5l7 7-7 7" />
              </svg>
            </Link>
            <Link href="/login" className="lp-btn lp-btn-ghost lp-btn-lg">
              Sign in to dashboard
            </Link>
          </div>
          <div className="lp-hero-trust">
            <span className="lp-trust-item">✓ 14-day free trial</span>
            <span className="lp-trust-divider" aria-hidden="true">
              ·
            </span>
            <span className="lp-trust-item">✓ No credit card</span>
            <span className="lp-trust-divider" aria-hidden="true">
              ·
            </span>
            <span className="lp-trust-item">✓ Cancel anytime</span>
          </div>
        </div>
        <div className="lp-hero-visual" aria-hidden="true">
          <div className="dashboard-preview">
            <div className="preview-header">
              <div className="preview-dots">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
            <div className="preview-grid">
              <div className="preview-card finance">
                <div className="preview-card-header">
                  <span className="dot" style={{ background: '#2563eb' }} />
                  <span>Revenue vs Expenses</span>
                </div>
                <div
                  className="preview-chart"
                  style={{ '--accent': '#2563eb' } as React.CSSProperties}
                />
              </div>
              <div className="preview-card inventory">
                <div className="preview-card-header">
                  <span className="dot" style={{ background: '#10b981' }} />
                  <span>Stock Levels</span>
                </div>
                <div
                  className="preview-chart"
                  style={{ '--accent': '#10b981' } as React.CSSProperties}
                />
              </div>
              <div className="preview-card procurement">
                <div className="preview-card-header">
                  <span className="dot" style={{ background: '#f59e0b' }} />
                  <span>Open POs</span>
                </div>
                <div
                  className="preview-chart"
                  style={{ '--accent': '#f59e0b' } as React.CSSProperties}
                />
              </div>
              <div className="preview-card hr">
                <div className="preview-card-header">
                  <span className="dot" style={{ background: '#8b5cf6' }} />
                  <span>Pending Leave</span>
                </div>
                <div
                  className="preview-chart"
                  style={{ '--accent': '#8b5cf6' } as React.CSSProperties}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section className="lp-section" id="modules" data-reveal>
        <div className="lp-section-inner">
          <header className="lp-section-header">
            <h2 className="lp-section-title">Four modules. One platform.</h2>
            <p className="lp-section-sub">
              Each module is powerful alone. Together, they eliminate the
              friction between teams that slows growing companies down.
            </p>
          </header>
          <div className="lp-module-grid">
            {moduleData.map((module, index) => (
              <article
                key={module.key}
                className="lp-module-card"
                style={
                  {
                    '--accent': module.accent,
                    '--bg': module.bg,
                    '--border': module.border,
                    transitionDelay: `${index * 80}ms`,
                  } as React.CSSProperties
                }
                data-reveal
                id={`module-${module.key}`}
              >
                <div
                  className="module-icon"
                  style={{ background: module.bg, borderColor: module.border }}
                >
                  <span style={{ color: module.accent }}>{module.icon}</span>
                </div>
                <h3 className="module-title">{module.label}</h3>
                <p className="module-description">{module.description}</p>
                <ul className="module-features">
                  {module.features.map(f => (
                    <li key={f}>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={module.href}
                  className="module-link"
                  style={{ '--accent': module.accent } as React.CSSProperties}
                >
                  Explore {module.label}
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Cross-module workflow */}
      <section className="lp-section lp-section-alt" id="workflow" data-reveal>
        <div className="lp-section-inner">
          <header className="lp-section-header">
            <h2 className="lp-section-title">Workflows that span modules</h2>
            <p className="lp-section-sub">
              Real business processes don't live in one department. ERP SaaS
              connects the dots automatically.
            </p>
          </header>
          <div className="lp-workflow">
            <div className="workflow-step" data-reveal id="step-1">
              <div className="step-number">1</div>
              <div className="step-content">
                <h3>Procurement creates a PO</h3>
                <p>
                  Finance auto-creates a committed spend entry. Inventory
                  reserves stock.
                </p>
              </div>
            </div>
            <div className="workflow-connector" aria-hidden="true" />
            <div className="workflow-step" data-reveal id="step-2">
              <div className="step-number">2</div>
              <div className="step-content">
                <h3>Warehouse receives goods</h3>
                <p>
                  Stock levels update instantly. Procurement marks PO received.
                  AP gets the invoice.
                </p>
              </div>
            </div>
            <div className="workflow-connector" aria-hidden="true" />
            <div className="workflow-step" data-reveal id="step-3">
              <div className="step-number">3</div>
              <div className="step-content">
                <h3>AP matches & pays</h3>
                <p>
                  3-way match (PO, receipt, invoice). Journal entry posts. Cash
                  flow forecast updates.
                </p>
              </div>
            </div>
            <div className="workflow-connector" aria-hidden="true" />
            <div className="workflow-step" data-reveal id="step-4">
              <div className="step-number">4</div>
              <div className="step-content">
                <h3>HR submits expense claim</h3>
                <p>
                  Manager approves. Finance reimburses. Payroll deducts. GL
                  updates automatically.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy */}
      <section className="lp-section" id="philosophy" data-reveal>
        <div className="lp-section-inner">
          <header className="lp-section-header">
            <h2 className="lp-section-title">
              Built for how teams actually work
            </h2>
            <p className="lp-section-sub">
              We opinionated the hard choices so you don't have to configure
              your way to clarity.
            </p>
          </header>
          <div className="lp-principles">
            <article className="principle" data-reveal id="principle-1">
              <div className="principle-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              </div>
              <h3>Convention over configuration</h3>
              <p>
                Sensible defaults for account structures, approval chains, and
                numbering series. Override only what you need.
              </p>
            </article>
            <article className="principle" data-reveal id="principle-2">
              <div className="principle-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 6v6l4 2" />
                </svg>
              </div>
              <h3>Real-time by default</h3>
              <p>
                No batch jobs, no overnight sync. When warehouse receives stock,
                finance sees it. When manager approves, payroll knows.
              </p>
            </article>
            <article className="principle" data-reveal id="principle-3">
              <div className="principle-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <h3>Audit trail on everything</h3>
              <p>
                Every change — who, when, what before, what after. Immutable
                logs for compliance, debugging, and peace of mind.
              </p>
            </article>
            <article className="principle" data-reveal id="principle-4">
              <div className="principle-icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                  <path d="M8 21h8M12 17v4" />
                </svg>
              </div>
              <h3>Multi-tenant, single-codebase</h3>
              <p>
                Your data is isolated. Your upgrades are instant. No "custom
                version" drift. Everyone on the same release, always.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="lp-cta" data-reveal id="cta">
        <div className="lp-cta-inner">
          <h2>Ready to consolidate?</h2>
          <p>
            Spin up the full stack in minutes. Explore a live, data-rich
            environment with sample data across all four modules.
          </p>
          <Link
            href="/register"
            className="lp-btn lp-btn-primary lp-btn-lg lp-cta-btn"
          >
            Create your workspace
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="lp-footer" role="contentinfo">
        <div className="lp-footer-inner">
          <div className="lp-footer-brand">
            <div className="lp-brand-wrapper">
              <Link href="/" className="lp-brand" aria-label="ERP SaaS Home">
                <span className="lp-logo" aria-hidden="true">
                  <svg viewBox="0 0 32 32" fill="none" width="32" height="32">
                    <rect
                      x="4"
                      y="4"
                      width="24"
                      height="24"
                      rx="6"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                    <path d="M10 10h12v12H10z" fill="currentColor" />
                    <path d="M13 13h6v6H13z" fill="#1f2933" />
                  </svg>
                </span>
                <span className="lp-brand-text">ERP SaaS</span>
              </Link>
            </div>
            <p>
              Unified operations platform for finance, inventory, procurement,
              and HR.
            </p>
          </div>
          <nav className="lp-footer-links" aria-label="Footer navigation">
            <div className="footer-column">
              <h4>Product</h4>
              <a href="/finance">Finance</a>
              <a href="/inventory">Inventory</a>
              <a href="/procurement">Procurement</a>
              <a href="/hr">Human Resources</a>
            </div>
            <div className="footer-column">
              <h4>Company</h4>
              <a href="#philosophy">Philosophy</a>
              <a href="/register">Pricing</a>
              <a href="/login">Login</a>
            </div>
            <div className="footer-column">
              <h4>Resources</h4>
              <a href="/dashboard">Live Demo</a>
              <a href="#workflow">Workflows</a>
              <a href="#workflow">Documentation</a>
              <a href="/dashboard">API Reference</a>
            </div>
          </nav>
        </div>
        <div className="lp-footer-bottom">
          <span>
            © {new Date().getFullYear()} ERP SaaS. All rights reserved.
          </span>
          <div className="lp-footer-legal">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
            <a href="#">Security</a>
          </div>
        </div>
      </footer>

      <style jsx>{`
        /* ===== CSS Variables & Reset ===== */
        :root {
          --bg: #f8fafc;
          --bg-alt: #ffffff;
          --fg: #1f2933;
          --fg-muted: #64748b;
          --border: #e2e8f0;
          --accent: #2563eb;
          --accent-hover: #1d4ed8;
        }

        @media (prefers-color-scheme: dark) {
          :root {
            --bg: #0f172a;
            --bg-alt: #1e293b;
            --fg: #f1f5f9;
            --fg-muted: #94a3b8;
            --border: #334155;
          }
        }

        .landing {
          font-family:
            'Inter',
            system-ui,
            -apple-system,
            sans-serif;
          color: var(--fg);
          background: var(--bg);
          min-height: 100vh;
          position: relative;
          overflow-x: hidden;
        }

        /* ===== Animated Background ===== */
        .bg-ambient {
          position: fixed;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          overflow: hidden;
        }

        .orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(48px);
          opacity: 0.3;
          transition: transform 0.3s ease-out;
          will-change: transform;
        }

        .orb-1 {
          width: 500px;
          height: 500px;
          background: radial-gradient(
            circle at 30% 30%,
            #2563eb,
            transparent 70%
          );
          top: -150px;
          right: -150px;
        }

        .orb-2 {
          width: 400px;
          height: 400px;
          background: radial-gradient(
            circle at 70% 70%,
            #10b981,
            transparent 70%
          );
          bottom: -100px;
          left: -100px;
        }

        .orb-3 {
          width: 300px;
          height: 300px;
          background: radial-gradient(
            circle at 50% 50%,
            #8b5cf6,
            transparent 70%
          );
          top: 40%;
          left: 50%;
          transform: translate(-50%, -50%);
          opacity: 0.18;
        }

        .grid-overlay {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(37, 99, 235, 0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(37, 99, 235, 0.03) 1px, transparent 1px);
          background-size: 60px 60px;
          mask-image: radial-gradient(
            ellipse 80% 80% at 50% 20%,
            black 30%,
            transparent 70%
          );
        }

        /* ===== Navigation ===== */
        .lp-nav {
          position: sticky;
          top: 0;
          z-index: 100;
          background: var(--bg);
          border-bottom: 1px solid transparent;
          transition: all 0.3s ease;
        }

        .lp-nav.scrolled {
          background: var(--bg-alt);
          border-bottom-color: var(--border);
          box-shadow: 0 1px 12px rgba(15, 23, 42, 0.06);
        }

        .lp-nav-inner {
          max-width: 1280px;
          margin: 0 auto;
          padding: 16px 24px;
          display: flex;
          align-items: center;
          gap: 32px;
        }

        .lp-brand-wrapper {
          display: flex;
          align-items: center;
          height: 100%;
        }

        .lp-brand {
          display: inline-flex;
          flex-direction: row;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: var(--fg);
          height: auto;
          line-height: 1;
        }

        .lp-logo {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--accent);
          flex-shrink: 0;
          line-height: 0;
          vertical-align: middle;
        }

        .lp-logo svg {
          display: block;
        }

        .lp-brand-text {
          font-weight: 700;
          font-size: 20px;
          line-height: 1;
          display: inline-flex;
          align-items: center;
          color: var(--fg);
          letter-spacing: -0.01em;
          vertical-align: middle;
        }

        .lp-links {
          display: flex;
          gap: 28px;
          margin-left: 16px;
        }

        .lp-links a {
          color: var(--fg-muted);
          font-size: 14px;
          font-weight: 500;
          text-decoration: none;
          position: relative;
          transition: color 0.15s;
        }

        .lp-links a::after {
          content: '';
          position: absolute;
          bottom: -4px;
          left: 0;
          width: 0;
          height: 2px;
          background: var(--accent);
          transition: width 0.2s;
        }

        .lp-links a:hover {
          color: var(--fg);
        }

        .lp-links a:hover::after {
          width: 100%;
        }

        .lp-nav-cta {
          margin-left: auto;
          display: flex;
          gap: 12px;
        }

        /* ===== Buttons ===== */
        .lp-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 10px 20px;
          border-radius: 10px;
          font-size: 14px;
          font-weight: 600;
          text-decoration: none;
          cursor: pointer;
          transition: all 0.15s ease;
          border: none;
          white-space: nowrap;
        }

        .lp-btn-primary {
          background: var(--accent);
          color: #fff;
          box-shadow: 0 4px 14px rgba(37, 99, 235, 0.3);
        }

        .lp-btn-primary:hover {
          background: var(--accent-hover);
          transform: translateY(-1px);
          box-shadow: 0 6px 20px rgba(37, 99, 235, 0.4);
        }

        .lp-btn-ghost {
          background: transparent;
          color: var(--fg);
          border: 1px solid var(--border);
        }

        .lp-btn-ghost:hover {
          background: var(--bg-alt);
          border-color: var(--accent);
        }

        .lp-btn-lg {
          padding: 14px 28px;
          font-size: 15px;
        }

        .lp-cta-btn:hover svg {
          transform: translateX(4px);
        }

        /* ===== Hero ===== */
        .lp-hero {
          position: relative;
          z-index: 1;
          padding: 100px 24px 140px;
          background:
            radial-gradient(
              ellipse 80% 60% at 50% 0%,
              rgba(37, 99, 235, 0.08) 0%,
              transparent 60%
            ),
            var(--bg);
        }

        .lp-hero-inner {
          max-width: 840px;
          margin: 0 auto 60px;
          text-align: center;
        }

        .lp-hero-badge {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          background: rgba(37, 99, 235, 0.1);
          color: var(--accent);
          border: 1px solid rgba(37, 99, 235, 0.2);
          padding: 8px 18px;
          border-radius: 999px;
          font-size: 13px;
          font-weight: 600;
          margin-bottom: 28px;
          animation: fadeUp 0.6s ease-out;
        }

        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .lp-title {
          font-size: clamp(38px, 5vw, 56px);
          line-height: 1.05;
          font-weight: 800;
          letter-spacing: -0.03em;
          margin: 0 0 20px;
          animation: fadeUp 0.6s ease-out 0.1s both;
        }

        .lp-accent {
          color: var(--accent);
          background: linear-gradient(135deg, var(--accent), #60a5fa);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .lp-subtitle {
          font-size: clamp(17px, 2.2vw, 20px);
          line-height: 1.7;
          color: var(--fg-muted);
          max-width: 640px;
          margin: 0 auto 36px;
          animation: fadeUp 0.6s ease-out 0.2s both;
        }

        .lp-hero-actions {
          display: flex;
          gap: 16px;
          justify-content: center;
          flex-wrap: wrap;
          animation: fadeUp 0.6s ease-out 0.3s both;
        }

        .lp-hero-trust {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          margin-top: 28px;
          font-size: 13px;
          color: var(--fg-muted);
          animation: fadeUp 0.6s ease-out 0.4s both;
        }

        .lp-trust-divider {
          opacity: 0.3;
        }

        .lp-hero-visual {
          max-width: 900px;
          margin: 0 auto;
          animation: fadeUp 0.8s ease-out 0.3s both;
        }

        .dashboard-preview {
          background: var(--bg-alt);
          border: 1px solid var(--border);
          border-radius: 16px;
          box-shadow:
            0 4px 24px rgba(0, 0, 0, 0.06),
            0 0 0 1px rgba(255, 255, 255, 0.5) inset;
          overflow: hidden;
        }

        .preview-header {
          height: 40px;
          background: var(--bg);
          border-bottom: 1px solid var(--border);
          display: flex;
          align-items: center;
          padding: 0 16px;
        }

        .preview-dots {
          display: flex;
          gap: 6px;
        }

        .preview-dots span {
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background: var(--border);
        }

        .preview-dots span:first-child {
          background: #ef4444;
        }
        .preview-dots span:nth-child(2) {
          background: #f59e0b;
        }
        .preview-dots span:last-child {
          background: #22c55e;
        }

        .preview-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 16px;
          padding: 20px;
        }

        .preview-card {
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 12px;
          padding: 16px;
          transition:
            transform 0.2s,
            box-shadow 0.2s;
        }

        .preview-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
        }

        .preview-card-header {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          font-weight: 600;
          color: var(--fg-muted);
          margin-bottom: 12px;
        }

        .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
        }

        .preview-chart {
          height: 60px;
          background:
            linear-gradient(180deg, var(--accent) 0%, transparent 100%),
            repeating-linear-gradient(
              90deg,
              transparent,
              transparent 22px,
              rgba(255, 255, 255, 0.1) 22px,
              rgba(255, 255, 255, 0.1) 24px
            );
          border-radius: 8px;
          position: relative;
          overflow: hidden;
        }

        .preview-chart::before {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 60%;
          background: linear-gradient(180deg, transparent, var(--accent));
          opacity: 0.3;
          clip-path: polygon(
            0 100%,
            10% 80%,
            25% 90%,
            40% 60%,
            55% 75%,
            70% 50%,
            85% 65%,
            100% 40%,
            100% 100%,
            0 100%
          );
        }

        /* ===== Section Base ===== */
        .lp-section {
          position: relative;
          z-index: 1;
          padding: 100px 24px;
        }

        .lp-section-alt {
          background: var(--bg-alt);
          border-top: 1px solid var(--border);
          border-bottom: 1px solid var(--border);
        }

        .lp-section-inner {
          max-width: 1180px;
          margin: 0 auto;
        }

        .lp-section-header {
          text-align: center;
          margin-bottom: 60px;
        }

        .lp-section-title {
          font-size: clamp(30px, 4vw, 40px);
          line-height: 1.15;
          font-weight: 800;
          letter-spacing: -0.02em;
          margin: 0 0 14px;
        }

        .lp-section-sub {
          font-size: 17px;
          line-height: 1.6;
          color: var(--fg-muted);
          max-width: 580px;
          margin: 0 auto;
        }

        /* ===== Modules Grid ===== */
        .lp-module-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
          gap: 24px;
        }

        .lp-module-card {
          background: var(--bg-alt);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 32px;
          opacity: 0;
          transform: translateY(24px);
          transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
          position: relative;
          overflow: hidden;
        }

        .lp-module-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 4px;
          background: linear-gradient(
            90deg,
            var(--accent),
            color-mix(in srgb, var(--accent) 60%, white)
          );
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 0.4s ease;
        }

        .lp-module-card:hover::before {
          transform: scaleX(1);
        }

        .lp-module-card:hover {
          transform: translateY(-4px);
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.08);
          border-color: var(--accent);
        }

        .lp-module-card[data-reveal] {
          opacity: 0;
          transform: translateY(24px);
        }

        .lp-module-card[data-reveal].is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .module-icon {
          width: 56px;
          height: 56px;
          border-radius: 14px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
          border: 1px solid var(--border);
          transition: all 0.2s;
        }

        .lp-module-card:hover .module-icon {
          border-color: var(--accent);
          background: var(--bg);
        }

        .module-icon svg {
          width: 26px;
          height: 26px;
        }

        .module-title {
          font-size: 20px;
          font-weight: 700;
          margin: 0 0 10px;
        }

        .module-description {
          font-size: 15px;
          line-height: 1.6;
          color: var(--fg-muted);
          margin: 0 0 20px;
        }

        .module-features {
          list-style: none;
          padding: 0;
          margin: 0 0 24px;
        }

        .module-features li {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 13px;
          color: var(--fg);
          padding: 8px 0;
          border-bottom: 1px solid var(--border);
        }

        .module-features li:last-child {
          border-bottom: none;
        }

        .module-features svg {
          flex-shrink: 0;
          color: var(--accent);
        }

        .module-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-weight: 600;
          font-size: 14px;
          color: var(--accent);
          text-decoration: none;
          transition: gap 0.2s;
        }

        .module-link:hover {
          gap: 12px;
        }

        /* ===== Workflow ===== */
        .lp-workflow {
          display: flex;
          align-items: flex-start;
          gap: 0;
          overflow-x: auto;
          padding: 16px 8px;
          margin: 0 -8px;
          scroll-snap-type: x mandatory;
          -webkit-overflow-scrolling: touch;
        }

        .workflow-step {
          flex: 0 0 280px;
          max-width: 280px;
          scroll-snap-align: start;
          position: relative;
          padding: 24px 16px;
        }

        .workflow-step:not(:last-child)::after {
          content: '';
          position: absolute;
          top: 36px;
          right: -24px;
          width: 48px;
          height: 2px;
          background: linear-gradient(90deg, var(--border), transparent);
        }

        .step-number {
          width: 40px;
          height: 40px;
          border-radius: 50%;
          background: var(--accent);
          color: #fff;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 700;
          font-size: 16px;
          margin-bottom: 16px;
          box-shadow: 0 4px 14px rgba(37, 99, 235, 0.3);
        }

        .step-content h3 {
          font-size: 16px;
          font-weight: 700;
          margin: 0 0 6px;
        }

        .step-content p {
          font-size: 13px;
          line-height: 1.6;
          color: var(--fg-muted);
          margin: 0;
        }

        .workflow-connector {
          display: none;
        }

        @media (min-width: 900px) {
          .lp-workflow {
            flex-wrap: nowrap;
            overflow: visible;
            justify-content: space-between;
          }

          .workflow-step {
            flex: 1;
            max-width: none;
            text-align: center;
          }

          .workflow-step:not(:last-child)::after {
            display: none;
          }

          .workflow-connector {
            display: flex;
            flex: 1;
            height: 2px;
            background: linear-gradient(
              90deg,
              var(--accent),
              transparent 50%,
              var(--accent)
            );
            position: relative;
            margin-top: 18px;
          }

          .workflow-connector::before {
            content: '';
            position: absolute;
            top: -4px;
            left: 50%;
            transform: translateX(-50%);
            width: 10px;
            height: 10px;
            border-radius: 50%;
            background: var(--accent);
            box-shadow: 0 0 0 4px var(--bg-alt);
          }
        }

        /* ===== Principles ===== */
        .lp-principles {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
          gap: 24px;
        }

        .principle {
          background: var(--bg-alt);
          border: 1px solid var(--border);
          border-radius: 16px;
          padding: 32px;
          opacity: 0;
          transform: translateY(24px);
          transition: all 0.5s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .principle:hover {
          transform: translateY(-4px);
          box-shadow: 0 16px 32px rgba(0, 0, 0, 0.06);
          border-color: var(--accent);
        }

        .principle.is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        .principle-icon {
          width: 48px;
          height: 48px;
          border-radius: 12px;
          background: rgba(37, 99, 235, 0.1);
          border: 1px solid rgba(37, 99, 235, 0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 18px;
          color: var(--accent);
        }

        .principle-icon svg {
          width: 22px;
          height: 22px;
        }

        .principle h3 {
          font-size: 17px;
          font-weight: 700;
          margin: 0 0 8px;
        }

        .principle p {
          font-size: 14px;
          line-height: 1.65;
          color: var(--fg-muted);
          margin: 0;
        }

        /* ===== CTA ===== */
        .lp-cta {
          position: relative;
          z-index: 1;
          padding: 100px 24px;
          background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
          color: #fff;
          overflow: hidden;
        }

        .lp-cta::before {
          content: '';
          position: absolute;
          inset: 0;
          background:
            radial-gradient(
              circle at 20% 20%,
              rgba(37, 99, 235, 0.15) 0%,
              transparent 50%
            ),
            radial-gradient(
              circle at 80% 80%,
              rgba(139, 92, 246, 0.1) 0%,
              transparent 50%
            );
          pointer-events: none;
        }

        .lp-cta-inner {
          max-width: 640px;
          margin: 0 auto;
          text-align: center;
          position: relative;
          z-index: 1;
        }

        .lp-cta h2 {
          font-size: clamp(30px, 4vw, 40px);
          font-weight: 800;
          line-height: 1.15;
          letter-spacing: -0.02em;
          margin: 0 0 14px;
        }

        .lp-cta p {
          font-size: 17px;
          line-height: 1.65;
          color: rgba(255, 255, 255, 0.7);
          max-width: 520px;
          margin: 0 auto 32px;
        }

        .lp-cta-btn {
          background: var(--accent);
          color: #fff;
        }

        .lp-cta-btn:hover {
          background: #1d4ed8;
        }

        /* ===== Footer ===== */
        .lp-footer {
          position: relative;
          z-index: 1;
          background: var(--bg-alt);
          border-top: 1px solid var(--border);
          padding: 64px 24px 32px;
        }

        .lp-footer-inner {
          max-width: 1280px;
          margin: 0 auto 40px;
          display: grid;
          grid-template-columns: 1fr 2fr;
          gap: 48px;
          align-items: start;
        }

        .lp-footer-brand {
          max-width: 320px;
        }

        .lp-footer .lp-brand-wrapper {
          display: flex;
          align-items: center;
          margin-bottom: 12px;
        }

        .lp-footer .lp-brand {
          display: inline-flex;
          flex-direction: row;
          align-items: center;
          gap: 10px;
          text-decoration: none;
          color: var(--fg);
          line-height: 1;
        }

        .lp-footer-brand p {
          font-size: 14px;
          line-height: 1.7;
          color: var(--fg-muted);
          margin: 0;
        }

        .lp-footer-links {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 32px;
        }

        .footer-column h4 {
          font-size: 13px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.06em;
          color: var(--fg-muted);
          margin: 0 0 16px;
        }

        .footer-column a {
          display: block;
          font-size: 14px;
          color: var(--fg);
          text-decoration: none;
          padding: 6px 0;
          transition: color 0.15s;
        }

        .footer-column a:hover {
          color: var(--accent);
        }

        .lp-footer-bottom {
          max-width: 1280px;
          margin: 0 auto;
          padding-top: 32px;
          border-top: 1px solid var(--border);
          display: flex;
          justify-content: space-between;
          align-items: center;
          font-size: 13px;
          color: var(--fg-muted);
        }

        .lp-footer-legal {
          display: flex;
          gap: 24px;
        }

        .lp-footer-legal a {
          color: var(--fg-muted);
          text-decoration: none;
          transition: color 0.15s;
        }

        .lp-footer-legal a:hover {
          color: var(--accent);
        }

        /* ===== Scroll Reveal ===== */
        [data-reveal] {
          opacity: 0;
          transform: translateY(32px);
          transition:
            opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1),
            transform 0.7s cubic-bezier(0.16, 1, 0.3, 1);
        }

        [data-reveal].is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        /* Stagger delays for grid items */
        .lp-module-grid [data-reveal]:nth-child(1) {
          transition-delay: 0ms;
        }
        .lp-module-grid [data-reveal]:nth-child(2) {
          transition-delay: 80ms;
        }
        .lp-module-grid [data-reveal]:nth-child(3) {
          transition-delay: 160ms;
        }
        .lp-module-grid [data-reveal]:nth-child(4) {
          transition-delay: 240ms;
        }

        .lp-principles [data-reveal]:nth-child(1) {
          transition-delay: 0ms;
        }
        .lp-principles [data-reveal]:nth-child(2) {
          transition-delay: 80ms;
        }
        .lp-principles [data-reveal]:nth-child(3) {
          transition-delay: 160ms;
        }
        .lp-principles [data-reveal]:nth-child(4) {
          transition-delay: 240ms;
        }

        .lp-workflow [data-reveal]:nth-child(1) {
          transition-delay: 0ms;
        }
        .lp-workflow [data-reveal]:nth-child(2) {
          transition-delay: 100ms;
        }
        .lp-workflow [data-reveal]:nth-child(3) {
          transition-delay: 200ms;
        }
        .lp-workflow [data-reveal]:nth-child(4) {
          transition-delay: 300ms;
        }

        /* ===== Responsive ===== */
        @media (max-width: 900px) {
          .lp-links {
            display: none;
          }
          .lp-hero {
            padding: 72px 20px 100px;
          }
          .preview-grid {
            grid-template-columns: repeat(2, 1fr);
          }
          .lp-section {
            padding: 72px 20px;
          }
          .lp-footer-inner {
            grid-template-columns: 1fr;
            gap: 32px;
          }
          .lp-footer-links {
            grid-template-columns: repeat(2, 1fr);
          }
          .lp-footer-bottom {
            flex-direction: column;
            gap: 16px;
            text-align: center;
          }
        }

        @media (max-width: 640px) {
          .lp-module-grid {
            grid-template-columns: 1fr;
          }
          .lp-principles {
            grid-template-columns: 1fr;
          }
          .lp-footer-links {
            grid-template-columns: 1fr;
          }
          .preview-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          [data-reveal] {
            opacity: 1;
            transform: none;
            transition: none;
          }
          .orb {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
