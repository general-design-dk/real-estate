'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', l: '대시보드' },
  { href: '/ops', l: '운영 현황' },
  { href: '/sources', l: '데이터 출처' },
];
export function Nav() {
  const p = usePathname();
  return (
    <nav className="nav" aria-label="주 메뉴">
      {LINKS.map((x) => (
        <Link key={x.href} href={x.href} aria-current={p === x.href ? 'page' : undefined}>{x.l}</Link>
      ))}
    </nav>
  );
}
