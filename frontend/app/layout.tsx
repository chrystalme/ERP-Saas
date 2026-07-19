import { AuthProvider } from "@/lib/auth";
import "./globals.css";

export const metadata = {
  title: "ERP SaaS",
  description: "Enterprise Resource Planning SaaS",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
