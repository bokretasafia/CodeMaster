import React from 'react';
import { LuArrowLeft } from 'react-icons/lu';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * "Previous page" arrow. Uses real browser history when the visitor came from another page of the app,
 * and falls back to a sensible parent route when the page was opened directly (new tab, shared link, refresh).
 */
export default function BackButton({ to = '/dashboard', label }) {
  const navigate = useNavigate();
  const location = useLocation();
  const go = () => (location.key !== 'default' ? navigate(-1) : navigate(to));
  return (
    <button type="button" className="back-btn" onClick={go} aria-label={label ? `Go back to ${label}` : 'Go back to the previous page'}>
      <LuArrowLeft aria-hidden="true" /> <span>Back</span>
    </button>
  );
}
