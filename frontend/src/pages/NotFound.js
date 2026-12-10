import React from 'react';
import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Not found');
  return <div className="cm-404"><h1>404</h1><p>We couldn't find that page.</p><Link to="/home" className="cm-btn">Back to home</Link></div>;
}
