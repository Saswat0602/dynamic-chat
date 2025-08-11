// app/layout.tsx
import { Metadata } from 'next';
import './globals.css';
import { Providers } from '@/components/providers/Providers';
import AuthWrapper from '@/components/auth/AuthWrapper';
import ScreenSizeProvider from '@/components/common/ScreenSizeProvider';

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
      <body suppressHydrationWarning>
        <div suppressHydrationWarning>
          <Providers>
            <ScreenSizeProvider>
              <AuthWrapper>
                {children}
              </AuthWrapper>
            </ScreenSizeProvider>
          </Providers>
        </div>
      </body>
    </html>
  );
}
