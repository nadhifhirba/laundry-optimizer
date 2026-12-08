import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Nunito_Sans, Figtree } from 'next/font/google';

import './globals.css';

const nunitosans = Nunito_Sans({
  subsets: ['latin'], weight: ['400', '600', '700', '900'],
  variable: '--font-nunito', display: 'swap',
});

const figtree = Figtree({
  subsets: ['latin'],
  variable: '--font-figtree', display: 'swap',
});

export const metadata: Metadata = {
  title: 'Laundry Optimizer — Kapasitas & Booking',
  description: 'Cek kapasitas laundry terdekat, hitung biaya per kilo, dan simpan slot antar-jemput.',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FFFFFF',
};

const navItems = [
  { href: '/', label: 'Cari laundry' },
  { href: '/status', label: 'Status booking' },
];

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={`${nunitosans.variable} ${figtree.variable}`}>
        <a href="#content" className="skip-link">
          Langsung ke konten utama
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5v14" />
            <path d="m5 12 7 7 7-7" />
          </svg>
        </a>
        <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-5 sm:px-6 lg:px-8">
          <header className="mb-8 flex items-center justify-between gap-3 rounded-2xl border border-[#EEF2F5] bg-white px-5 py-3 shadow-sm">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B8D4E3] text-white" aria-hidden="true">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 3h10l1.5 4H5.5Z" />
                  <path d="M5.5 7h13l1 13h-15Z" />
                  <path d="M9.5 11.5c1.2 1.4 2.2 2 2.5 2s1.3-.6 2.5-2" />
                </svg>
              </span>
              <span className="flex flex-col">
                <h1 className="app-title text-[#1A1F24]" style={{ fontFamily: 'var(--font-nunito)' }}>
                  Laundry<span style={{ color: '#3F6350' }}>Optimizer</span>
                </h1>
                <span className="text-[10px] uppercase tracking-[0.12em] text-[#63727F]">Kapasitas &amp; booking</span>
              </span>
            </Link>
            <nav aria-label="Navigasi utama" className="flex items-center gap-1.5">
              {navItems.map((item) => (
                <Link
                  key={'nav-' + item.href}
                  href={item.href}
                  className="whitespace-nowrap rounded-full px-3 py-2 text-sm font-medium text-[#5C6B78] transition-all hover:bg-[#F0F5F8] hover:text-[#1A1F24] sm:px-4"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </header>
          <main id="content" tabIndex={-1} className="flex-1">{children}</main>
        </div>
      </body>
    </html>
  );
}
