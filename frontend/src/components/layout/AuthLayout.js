import React from 'react';
import { LuArrowLeft, LuCheck } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import robot from '../../assets/images/robot.png';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { BrandMark } from '../ui/Glyphs';

const POINTS = [
  'Six languages, nine chapters each',
  'Your code runs against real tests',
  'Hints before answers, every time',
];

/** Sign-in / sign-up / recovery: form on the left, the CodeMaster robot on the right (hidden below 900px). */
export default function AuthLayout({ title, subtitle, children, footer }) {
  useDocumentTitle(typeof title === 'string' ? title : '');
  return (
    <div className="auth">
      <main className="auth-main" id="main">
        <div className="auth-card">
          <div className="auth-top">
            <Link to="/home" className="site-logo auth-logo"><BrandMark />CodeMaster</Link>
            <Link to="/home" className="auth-back"><LuArrowLeft aria-hidden="true" />Back to home</Link>
          </div>
          <h1>{title}</h1>
          {subtitle && <p className="muted auth-sub">{subtitle}</p>}
          {children}
          {footer && <p className="auth-footer">{footer}</p>}
        </div>
      </main>
      <aside className="auth-aside" aria-hidden="true">
        <div className="auth-orbit"><span className="auth-orbit-1" /><span className="auth-orbit-2" /><span className="auth-orbit-3" /><span className="auth-spark auth-spark-1" /><span className="auth-spark auth-spark-2" /><span className="auth-spark auth-spark-3" /></div>
        <div className="auth-stage">
          <img src={robot} alt="" />
          <span className="auth-chip auth-chip-1"><span className="auth-chip-dot" />Tests: 2 of 2 passed</span>
          <span className="auth-chip auth-chip-2"><span className="auth-chip-dot" />+40 XP</span>
        </div>
        <div className="auth-pitch">
          <p className="auth-quote">Code a little every day. We will notice what you struggle with, and explain it.</p>
          <ul className="auth-points">
            {POINTS.map((p) => <li key={p}><LuCheck />{p}</li>)}
          </ul>
        </div>
      </aside>
    </div>
  );
}
