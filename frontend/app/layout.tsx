import { AuthProvider } from '@/components/AuthProvider';
import { ReduxProvider } from '@/components/ReduxProvider';
import { Sidebar } from '@/components/Sidebar';
import { SiteHeader } from '@/components/SiteHeader';
import { ToastProvider } from '@/components/Toast';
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
            <ToastProvider>
              <SiteHeader />
              <Sidebar />
              <main>{children}</main>
            </ToastProvider>
          </AuthProvider>
        </ReduxProvider>
      </body>
    </html>
  );
}
