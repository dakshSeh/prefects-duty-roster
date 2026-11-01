'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavItem {
  name: string;
  href: string;
  badge?: string;
  badgeType?: 'ai' | 'admin' | 'default';
  description: string;
  icon: (active: boolean) => React.ReactNode;
}

const NAV_ITEMS: NavItem[] = [
  {
    name: 'Duty Board',
    href: '/',
    description: 'Live roster & station assignments',
    icon: (active) => (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18" />
        <path d="M9 21V9" />
      </svg>
    ),
  },
  {
    name: 'Feedback',
    href: '/submit',
    description: 'Submit queries, suggestions & duty swaps',
    icon: (active) => (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    name: 'Intelligence',
    href: '/intelligence',
    badge: 'AI',
    badgeType: 'ai',
    description: 'Ask questions & analyze roster with Groq AI',
    icon: (active) => (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l2.4 4.8 5.6.8-4 4 1 5.6-5-2.6-5 2.6 1-5.6-4-4 5.6-.8L12 2z" />
      </svg>
    ),
  },
  {
    name: 'Admin',
    href: '/admin',
    badge: 'Passcode',
    badgeType: 'admin',
    description: 'Manage duties, review feedback & lock roster',
    icon: (active) => (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={active ? 2.4 : 1.8} strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
];

export default function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close menu when route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock body scroll when mobile menu is active
  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Keyboard accessibility: ESC closes the mobile drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) setOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open]);

  // Close menu if window resized to desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 768 && open) setOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [open]);

  return (
    <nav className="nav" role="navigation" aria-label="Main Navigation">
      <div className="nav-inner">
        {/* Brand Section */}
        <Link href="/" className="nav-brand" onClick={() => setOpen(false)}>
          <div className="nav-brand-logo-wrap">
            <img
              src="/school-crest.jpg"
              alt="Holy Angel School Hisar Crest"
              className="nav-brand-logo"
            />
          </div>
          <div className="nav-brand-info">
            <span className="nav-brand-school">Holy Angel School</span>
            <span className="nav-brand-title">Prefect Duties</span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="nav-desktop-cluster">
          <ul className="nav-links">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`nav-link ${isActive ? 'active' : ''} ${item.badgeType ? `nav-link-${item.badgeType}` : ''}`}
                  >
                    <span className="nav-link-icon">{item.icon(isActive)}</span>
                    <span className="nav-link-name">{item.name}</span>
                    {item.badge && (
                      <span className={`nav-badge nav-badge-${item.badgeType || 'default'}`}>
                        {item.badge}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          className={`nav-toggle ${open ? 'open' : ''}`}
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open navigation menu'}
          type="button"
        >
          <span className="nav-toggle-box">
            <span className="nav-toggle-inner"></span>
          </span>
        </button>
      </div>

      {/* Mobile Backdrop Overlay */}
      {open && (
        <div
          className="nav-backdrop"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Navigation Drawer */}
      <div className={`nav-mobile-drawer ${open ? 'open' : ''}`}>
        <div className="nav-mobile-header">
          <div className="nav-mobile-badge-box">
            <img
              src="/school-crest.jpg"
              alt="Holy Angel School Hisar"
              className="nav-mobile-logo"
            />
            <div>
              <div className="nav-mobile-council">Prefectorial Council</div>
              <div className="nav-mobile-motto">From Ignorance to Enlightenment</div>
            </div>
          </div>
        </div>

        <div className="nav-mobile-list">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-mobile-item ${isActive ? 'active' : ''}`}
                onClick={() => setOpen(false)}
              >
                <div className={`nav-mobile-item-icon ${item.badgeType || 'default'}`}>
                  {item.icon(isActive)}
                </div>
                <div className="nav-mobile-item-text">
                  <div className="nav-mobile-item-title-row">
                    <span className="nav-mobile-item-title">{item.name}</span>
                    {item.badge && (
                      <span className={`nav-badge nav-badge-${item.badgeType || 'default'}`}>
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <span className="nav-mobile-item-desc">{item.description}</span>
                </div>
                <svg
                  className="nav-mobile-chevron"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </Link>
            );
          })}
        </div>

        <div className="nav-mobile-footer">
          <div className="nav-mobile-footer-tag">Official Duty Management System</div>
          <div className="nav-mobile-footer-session">Academic Session 2026–2027</div>
        </div>
      </div>
    </nav>
  );
}
