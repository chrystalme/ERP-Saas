import { AuthProvider } from '@/components/AuthProvider';
import { ReduxProvider } from '@/components/ReduxProvider';
import { Sidebar } from '@/components/Sidebar';
import './globals.css';

export const metadata = {
  title: 'ERP SaaS',
  description: 'Enterprise Resource Planning SaaS',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <ReduxProvider>
          <AuthProvider>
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
            <Sidebar />
            <main>{children}</main>
          </AuthProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
