import React from 'react';
import AppLayout from '../layout/AppLayout';

/** Centered card used by the account-settings flows (change password, change e-mail, delete account…). */
export default function FormCard({ title, subtitle, onSubmit, children, msg = {}, button, busy, loading, danger = false, back = { to: '/settings', label: 'Settings' } }) {
  return (
    <AppLayout title={title} subtitle={subtitle} back={back} width="narrow">
      <form className="panel stack" onSubmit={onSubmit} noValidate>
        {children}
        {msg.error && <div className="form-error" role="alert">{msg.error}</div>}
        {msg.info && <div className="form-success">{msg.info}</div>}
        <button type="submit" className={`btn ${danger ? 'btn-danger' : ''}`} disabled={loading}>{loading ? busy : button}</button>
      </form>
    </AppLayout>
  );
}
