import React, { useEffect, useState } from 'react';
import { LuFlame, LuMenu, LuX, LuZap } from 'react-icons/lu';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import BackButton from './BackButton';
import Breadcrumbs from './Breadcrumbs';
import Sidebar from './Sidebar';

/**
 * The one shell every signed-in page uses: sidebar (drawer below 1024px), sticky top bar with
 * back arrow + breadcrumbs + XP/streak, and a consistent page header.
 *   back   : true | {to, label}  -> shows the "previous page" arrow
 *   crumbs : [{label, to}]       -> breadcrumb trail (hidden on phones)
 *   width  : 'narrow' | 'default' | 'wide'
 */
export default function AppLayout({ title, subtitle, actions, back, crumbs, width = 'default', children, headless = false, documentTitle }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useDocumentTitle(documentTitle || (typeof title === 'string' ? title : ''));
  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [open]);
  const backProps = back === true ? {} : back || null;

  return (
    <div className="app" data-nav={open ? 'open' : 'closed'}>
      <a className="sr-only" href="#main">Skip to content</a>
      <Sidebar />
      <div className="scrim" onClick={() => setOpen(false)} aria-hidden="true" />
      <div className="app-main">
        <span key={`beam-${pathname}`} className="route-beam" aria-hidden="true" />
        <header className="topbar">
          <button className="icon-btn menu-btn" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="app-sidebar" onClick={() => setOpen(!open)}>{open ? <LuX /> : <LuMenu />}</button>
          {backProps && <BackButton {...backProps} />}
          {crumbs ? <Breadcrumbs items={crumbs} /> : headless && <span className="topbar-title">{typeof title === 'string' ? title : ''}</span>}
          {user && (
            <div className="topbar-stats">
              <span className="stat-pill stat-xp" title="Experience points"><LuZap aria-hidden="true" />{user.xp} XP</span>
              <span className="stat-pill stat-streak" title="Day streak"><LuFlame aria-hidden="true" />{user.current_streak}</span>
            </div>
          )}
        </header>
        <main key={pathname} id="main" className={`page ${width === 'narrow' ? 'page-narrow' : width === 'wide' ? 'page-wide' : ''}`}>
          {!headless && (title || actions) && (
            <div className="page-head">
              <div>{title && <h1>{title}</h1>}{subtitle && <p>{subtitle}</p>}</div>
              {actions && <div className="page-actions">{actions}</div>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
