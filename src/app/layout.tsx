import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Barlow_Condensed, JetBrains_Mono } from 'next/font/google';

import { SiteNav } from '@/components/site-nav';
import './globals.css';

const barlow = Barlow_Condensed({
  subsets: ['latin'],
  weight: ['700'],
  variable: '--font-barlow',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Laundry Optimizer, timbangan kiloan Jakarta',
  description:
    'Timbang cucian, lihat harga per laundry sekitar Jakarta Pusat, lalu simpan slot antar jemput.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#f5f1e8',
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" className={`${barlow.variable} ${jetbrains.variable}`}>
      <body>
        <a href="#content" className="skip-link">
          Langsung ke isi
        </a>
        <header className="site-head">
          <div className="shell site-head-inner">
            <Link href="/" className="wordmark" aria-label="Laundry Optimizer, kembali ke beranda">
              <span className="wordmark-plate" aria-hidden="true" />
              Laundry Optimizer
            </Link>
            <SiteNav />
          </div>
        </header>
        <main id="content" tabIndex={-1}>
          {children}
        </main>
        <footer className="site-foot shell">
          <span className="wordmark">
            <span className="wordmark-plate" aria-hidden="true" />
            Laundry Optimizer
          </span>
          <span>Data contoh, tersimpan di perangkat ini.</span>
        </footer>
      </body>
    </html>
  );
}
