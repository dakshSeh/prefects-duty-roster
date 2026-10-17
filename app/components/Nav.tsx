'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <nav className="nav">
      <div className="nav-inner">
        <Link href="/" className="nav-brand">
          <span className="nav-brand-icon" style={{ fontSize: '11px', letterSpacing: '0.05em' }}>HAS</span>
          <span className="nav-brand-text">Prefect Duties</span>
        </Link>

        <button
          className="nav-toggle"
          onClick={() => setOpen(!open)}
          aria-label="Toggle navigation"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            {open ? (
              <path d="M18 6L6 18M6 6l12 12" />
            ) : (
              <>
                <line x1="3" y1="6" x2="21" y2="6" />
                <line x1="3" y1="12" x2="21" y2="12" />
                <line x1="3" y1="18" x2="21" y2="18" />
              </>
            )}
          </svg>
        </button>

        <ul className={`nav-links${open ? ' open' : ''}`}>
          <li>
            <Link
              href="/"
              className={`nav-link${pathname === '/' ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              Duty Board
            </Link>
          </li>
          <li>
            <Link
              href="/submit"
              className={`nav-link${pathname === '/submit' ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              Submit Feedback
            </Link>
          </li>
          <li>
            <Link
              href="/intelligence"
              className={`nav-link${pathname === '/intelligence' ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <span style={{ marginRight: 4 }}>✨</span>
              Intelligence
            </Link>
          </li>
          <li>
            <Link
              href="/admin"
              className={`nav-link admin-link${pathname === '/admin' ? ' active' : ''}`}
              onClick={() => setOpen(false)}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ verticalAlign: 'middle', marginRight: 4 }}>
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              </svg>
              Admin
            </Link>
          </li>
        </ul>
      </div>
    </nav>
  );
}
