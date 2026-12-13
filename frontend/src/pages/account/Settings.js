import React from 'react';
import { LuChevronRight } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout';

const ROWS = [
  ['/change-password-profile', 'Change password', 'Use your current password to set a new one.'],
  ['/forgot-password-profile', 'Forgot password', 'Get a code by e-mail and set a new password without the old one.'],
  ['/change-email-profile', 'Change e-mail', 'We send a code to both your old and your new address.'],
];

export default function Settings() {
  return (
    <AppLayout title="Settings" subtitle="Account security and data." back={{ to: '/profile', label: 'Profile' }} width="narrow" documentTitle="Settings">
      <ul className="rows panel" role="list" style={{ padding: '0 0.5rem' }}>
        {ROWS.map(([to, t, d]) => <li key={to}><Link className="row-link" to={to}><span className="grow"><b>{t}</b><br /><span className="faint">{d}</span></span><LuChevronRight aria-hidden="true" /></Link></li>)}
      </ul>
      <section className="panel danger-zone mt-6">
        <h2>Delete account</h2>
        <p className="muted">Permanently removes your account, progress and certificates. This cannot be undone.</p>
        <Link className="btn btn-danger mt-4" to="/delete-account">Delete my account</Link>
      </section>
    </AppLayout>
  );
}
