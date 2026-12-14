import React from 'react';

export function Spinner({ label = 'Loading…' }) {
  return <div className="spinner" role="status"><span className="spinner-dot" aria-hidden="true" />{label}</div>;
}

/** Renders loading / error; renders nothing otherwise (callers render their content when data is ready). */
export function PageState({ loading, error, onRetry, label, dark = false }) {
  if (!loading && !error) return null;
  return (
    <div className={`state${dark ? ' state-dark' : ''}`}>
      {loading ? <Spinner label={label} /> : (
        <>
          <p className="error-text" role="alert">{error}</p>
          {onRetry && <button className="btn btn-secondary" onClick={onRetry}>Try again</button>}
        </>
      )}
    </div>
  );
}
