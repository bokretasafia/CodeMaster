import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import Sidebar from './Sidebar';

const TOP = [['home', '/home'], ['courses', '/courses'], ['profile', '/profile'], ['tools', '/tools'], ['about us', '/about-us']];

/** Dashboard-style page: fixed navy sidebar + white rounded panel with the pill navigation. */
export default function AppShell({ title, subtitle, actions, children, wide = false }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useDocumentTitle(title);
  return (
    <div className="dashboard-layout cm-shell">
      <Sidebar />
      <main className="cm-main">
        <div className={`cm-panel${wide ? ' cm-panel-wide' : ''}`}>
          <div className="dashboard-navbar-container">
            <div className="dashboard-navbar">
              {TOP.map(([label, path]) => (
                <button key={label} className={`nav-link ${pathname === path ? 'active' : ''}`} onClick={() => navigate(path)}>{label}</button>
              ))}
            </div>
          </div>
          {(title || actions) && (
            <header className="cm-head">
              <div>
                {title && <h1 className="cm-h1">{title}</h1>}
                {subtitle && <p className="cm-sub">{subtitle}</p>}
              </div>
              {actions && <div className="cm-head-actions">{actions}</div>}
            </header>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
