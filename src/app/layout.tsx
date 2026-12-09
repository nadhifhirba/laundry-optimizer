import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Unbounded, Public_Sans } from 'next/font/google';

import { SiteNav } from '@/components/site-nav';
import './globals.css';

const display = Unbounded({
  subsets: ['latin'],
  variable: '--font-display-face',
  display: 'swap',
});

const text = Public_Sans({
  subsets: ['latin'],
  variable: '--font-text-face',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Timbang, laundry kiloan Jakarta Pusat',
  description:
    'Timbang cucian, lihat harga tiap laundry di Jakarta Pusat, lalu pesan jemput dan antar.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#1747c9',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" className={`${display.variable} ${text.variable}`}>
      <body>
        <a href="#content" className="skip-link">
          Langsung ke isi
        </a>
        <header className="site-head">
          <div className="shell site-head-inner">
            <Link href="/" className="wordmark" aria-label="Timbang, kembali ke beranda">
              Timbang<span className="wm-dot" aria-hidden="true" />
            </Link>
            <SiteNav />
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-foot">
          <div className="shell site-foot-inner">
            <span className="wordmark">Timbang<span className="wm-dot" aria-hidden="true" /></span>
            <span>Data contoh, tersimpan di perangkat ini.</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
