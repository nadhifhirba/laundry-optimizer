'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function SiteNav() {
  const pathname = usePathname();
  const onOrders = pathname.startsWith('/status');

  return (
    <nav className="site-nav" aria-label="Navigasi utama">
      <Link href="/" className="nav-link" aria-current={pathname === '/' ? 'page' : undefined}>
        Laundry
      </Link>
      <Link href="/status" className="nav-link" aria-current={onOrders ? 'page' : undefined}>
        Pesanan
      </Link>
    </nav>
  );
}
