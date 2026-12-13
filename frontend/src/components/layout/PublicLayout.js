import React, { useState } from 'react';
import { LuLibrary, LuMail, LuMapPin, LuMenu, LuPhone, LuX } from 'react-icons/lu';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div>
          <Link to="/home" className="site-logo"><span className="brand-mark" aria-hidden="true"><LuLibrary /></span>CodeMaster</Link>
          <p className="mt-4">The learning platform that reads your code, explains your mistakes and adapts to your level.</p>
        </div>
        <div>
          <h3>Platform</h3>
          <ul><li><Link to="/courses">Courses</Link></li><li><Link to="/resources">Articles</Link></li><li><Link to="/about-us">About us</Link></li><li><Link to="/signup">Create an account</Link></li></ul>
        </div>
        <div>
          <h3>Contact</h3>
          <ul>
            <li><LuMapPin aria-hidden="true" size={16} />ENSIA, Sidi Abdellah, Algiers, Algeria</li>
            <li><LuMail aria-hidden="true" size={16} />codemaster@hello.com</li>
            <li><LuPhone aria-hidden="true" size={16} />+1 386-688-3295</li>
          </ul>
        </div>
      </div>
      <div className="site-footer-bottom">&copy; {new Date().getFullYear()} CodeMaster. All rights reserved.</div>
    </footer>
  );
}

export default function PublicLayout({ title, children }) {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  useDocumentTitle(title);
  const close = () => setOpen(false);
  return (
    <>
      <a className="sr-only" href="#main">Skip to content</a>
      <header className="site-header" data-open={open}>
        <div className="site-header-inner">
          <Link to="/home" className="site-logo"><span className="brand-mark" aria-hidden="true"><LuLibrary /></span>CodeMaster</Link>
          <nav className="site-nav" aria-label="Main">
            <NavLink to="/home" onClick={close}>Home</NavLink>
            <NavLink to="/courses" onClick={close}>Courses</NavLink>
            <NavLink to="/resources" onClick={close}>Articles</NavLink>
            <NavLink to="/about-us" onClick={close}>About us</NavLink>
          </nav>
          <div className="site-actions">
            {isAuthenticated ? (
              <><Link to="/dashboard" className="btn btn-sm">Dashboard</Link><button className="btn btn-secondary btn-sm" onClick={async () => { await logout(); navigate('/home'); }}>Log out</button></>
            ) : (
              <><Link to="/login" className="btn btn-secondary btn-sm">Log in</Link><Link to="/signup" className="btn btn-sm">Sign up</Link></>
            )}
          </div>
          <button className="icon-btn site-burger" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <LuX /> : <LuMenu />}</button>
        </div>
      </header>
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}
