import React from 'react';

export function Spinner({ label = 'Loading…' }) {
  return <div className="cm-spinner" role="status"><span className="cm-spinner-dot" />{label}</div>;
}

/** Shows loading / error, otherwise renders nothing (callers render their content when `ok`). */
export function PageState({ loading, error, onRetry, dark = false, label }) {
  if (!loading && !error) return null;
  return (
    <div className={`cm-state ${dark ? 'cm-state-dark' : ''}`}>
      {loading ? <Spinner label={label} /> : (
        <>
          <p className="cm-error-text">{error}</p>
          {onRetry && <button className="cm-btn" onClick={onRetry}>Try again</button>}
        </>
      )}
    </div>
  );
}
