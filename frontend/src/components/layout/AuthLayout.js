import React from 'react';
import { LuLibrary } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import robot from '../../assets/images/robot.png';
import useDocumentTitle from '../../hooks/useDocumentTitle';

/** Sign-in / sign-up / recovery: form on the left, the CodeMaster robot on the right (hidden on phones). */
export default function AuthLayout({ title, subtitle, children, footer }) {
  useDocumentTitle(typeof title === 'string' ? title : '');
  return (
    <div className="auth">
      <main className="auth-main" id="main">
        <div className="auth-card">
          <Link to="/home" className="site-logo auth-logo"><span className="brand-mark" aria-hidden="true"><LuLibrary /></span>CodeMaster</Link>
          <h1>{title}</h1>
          {subtitle && <p className="muted auth-sub">{subtitle}</p>}
          {children}
          {footer && <p className="auth-footer">{footer}</p>}
        </div>
      </main>
      <aside className="auth-aside" aria-hidden="true">
        <img src={robot} alt="" />
        <p>Code a little every day. We will notice what you struggle with, and explain it.</p>
      </aside>
    </div>
  );
}
