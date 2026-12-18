import Link from 'next/link';
import { SITE } from '@/lib/site';

const Instagram = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
  </svg>
);

const Threads = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
    <path d="M16.6 11.3c-.4-2.4-2-3.6-4.4-3.6-2.1 0-3.6 1.2-3.9 2.9" />
    <path d="M17.3 11.6c-2.6-1.4-7.4-1.2-7.4 1.6 0 1.4 1.3 2.3 2.8 2.2 2.6-.1 3.6-2.2 3.4-5.6" />
    <path d="M19.2 8.4C18 5.2 15.4 3.5 12 3.5 7 3.5 4 7 4 12s3 8.5 8 8.5c4 0 6.8-2.2 6.8-5.2 0-2-1.2-3.2-2.3-3.7" />
  </svg>
);

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="foot-top">
          <div>
            <b className="foot-brand">{SITE.name}</b>
            <small className="foot-copy">© {new Date().getFullYear()} {SITE.owner}. All rights reserved.</small>
          </div>
          <div className="foot-sns">
            <a href={SITE.instagram} target="_blank" rel="noopener noreferrer" aria-label="인스타그램"><Instagram /></a>
            <a href={SITE.threads} target="_blank" rel="noopener noreferrer" aria-label="스레드"><Threads /></a>
          </div>
        </div>
        <div className="foot-bottom">
          <p className="foot-note">공개 통계를 모아 보여줄 뿐 투자 조언이 아닙니다.</p>
          <Link href="/sources" className="foot-link">데이터 출처</Link>
        </div>
      </div>
    </footer>
  );
}
