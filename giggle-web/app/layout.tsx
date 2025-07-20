// app/layout.tsx
import { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers/Providers';
import ProtectedRoute from '@/components/auth/ProtectedRoute';
import AuthGuard from '@/components/auth/AuthGuard';

export const metadata: Metadata = {
  title: "Giggle",
  description: "A modern chat app",
  icons: {
    icon: "/logo.ico",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/logo.ico" type="image/ico" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('giigle-theme');
                  if (!theme) {
                    theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
                  }
                  document.documentElement.classList.add(theme);
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body>
        <Providers>
          <AuthGuard>
            <ProtectedRoute>
              {children}
            </ProtectedRoute>
          </AuthGuard>
        </Providers>
      </body>
    </html>
  );
}
