import React from 'react';
import useDocumentTitle from '../../hooks/useDocumentTitle';

/** Glass modal used by all the small "settings" forms (original forgot-* markup). */
export default function ForgotModal({ title, onSubmit, loading, button, busy, msg = {}, children }) {
  useDocumentTitle(title);
  return (
    <div className="forgot-bg">
      <div className="forgot-overlay">
        <div className="forgot-modal">
          <h2 className="forgot-title">{title}</h2>
          <form onSubmit={onSubmit} noValidate>
            {children}
            {msg.error && <div className="error-message" role="alert">{msg.error}</div>}
            {msg.info && <div className="success-message">{msg.info}</div>}
            <button type="submit" className="forgot-btn" disabled={loading}>{loading ? busy : button}</button>
          </form>
        </div>
      </div>
    </div>
  );
}
