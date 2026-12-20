import type { Metadata, Viewport } from 'next';
import { SwRegister } from '@/components/sw-register';
import Link from 'next/link';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';

import { Mark, Wordmark } from '@/components/logo';
import { SiteNav } from '@/components/site-nav';
import './globals.css';

const display = localFont({
  src: '../fonts/unbounded-latin-wght-normal.woff2',
  variable: '--font-display-face',
  weight: '200 900',
  display: 'swap',
});

const text = localFont({
  src: '../fonts/public-sans-latin-wght-normal.woff2',
  variable: '--font-text-face',
  weight: '100 900',
  display: 'swap',
});

export const metadata: Metadata = {
  appleWebApp: { capable: true, title: 'Timbang', statusBarStyle: 'default' },
  icons: { icon: [{ url: '/icon.svg', type: 'image/svg+xml' }], apple: '/icons/apple-touch-icon.png' },
  title: { default: 'Laundry · Timbang', template: '%s · Timbang' },
  description:
    'Timbang cucian, lihat harga tiap laundry di Jakarta, lalu pesan jemput dan antar.',
};

export const viewport: Viewport = {
  viewportFit: 'cover',
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1747c9',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" className={`${display.variable} ${text.variable}`}>
      <body>
        <SwRegister />
        <a href="#content" className="skip-link">
          Langsung ke isi
        </a>
        <header className="site-head">
          <Link href="/" className="wordmark" aria-label="Timbang, kembali ke beranda">
            <Mark />
            <Wordmark />
          </Link>
          <SiteNav />
        </header>
        <main id="content" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
