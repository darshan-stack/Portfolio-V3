import Footer from '@/components/common/Footer';
import Navbar from '@/components/common/Navbar';
import { ThemeProvider } from '@/components/common/ThemeProviders';
import VisitorCounter from '@/components/common/VisitorCounter';
import { generateMetadata as getMetadata } from '@/config/Meta';
import ReactLenis from 'lenis/react';
import { ViewTransitions } from 'next-view-transitions';
import { Geist_Mono, Orbitron } from 'next/font/google';

import './globals.css';

const geistMono = Geist_Mono({
  subsets: ['latin'],
  weight: ['100', '200', '300', '400', '500', '600', '700', '800', '900'],
  variable: '--font-geist-mono',
});

// Keep Newsreader styling via the existing CSS fallback stack; avoid a build-time Google Fonts fetch.

const orbitron = Orbitron({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
  variable: '--font-orbitron',
});

export const metadata = getMetadata('/');

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ViewTransitions>
      <html lang="en" suppressHydrationWarning className="overflow-x-hidden">
        <body
          className={`${geistMono.variable} ${orbitron.variable} font-mono antialiased text-sm overflow-x-hidden w-full`}
        >
          <ThemeProvider
            attribute="class"
            defaultTheme="light"
            enableSystem
            disableTransitionOnChange
          >
            <ReactLenis root>
              <div className="site-shell">
                <Navbar />
                <main className="site-main">{children}</main>
                <Footer />
              </div>
              <VisitorCounter />
            </ReactLenis>
          </ThemeProvider>
        </body>
      </html>
    </ViewTransitions>
  );
}
