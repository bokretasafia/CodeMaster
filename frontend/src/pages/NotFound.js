import React from 'react';
import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { BrandMark } from '../components/ui/Glyphs';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <div className="notfound">
      <div className="notfound-inner">
        <Link to="/home" className="site-logo"><BrandMark />CodeMaster</Link>
        <p className="notfound-code" aria-hidden="true">404</p>
        <h1>We couldn't find that page.</h1>
        <p className="muted">The link may be old, or the page may have moved. Head back to the landing page or open your dashboard.</p>
        <div className="cluster">
          <Link to="/home" className="btn btn-lg">Back to home</Link>
          <Link to="/dashboard" className="btn btn-secondary btn-lg">Open dashboard</Link>
        </div>
      </div>
    </div>
  );
}
