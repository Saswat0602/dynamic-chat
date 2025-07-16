

// app/layout.tsx
import { Metadata } from 'next';
import './globals.css';
import { ThemeProvider } from '@/context/ThemeContext';
export const metadata: Metadata = {
  title: "Giigle",
  description: "A modern chat app",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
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
        <ThemeProvider defaultTheme="light" storageKey="giigle-theme">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
