import React from 'react';
import { LuChevronRight } from 'react-icons/lu';
import { Link } from 'react-router-dom';

/** items: [{label, to?}] — the last one is the current page. */
export default function Breadcrumbs({ items = [] }) {
  if (!items.length) return null;
  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      {items.map((it, i) => (
        <React.Fragment key={`${it.label}-${i}`}>
          {i > 0 && <LuChevronRight aria-hidden="true" />}
          {it.to && i < items.length - 1 ? <Link to={it.to}>{it.label}</Link> : <span aria-current={i === items.length - 1 ? 'page' : undefined}>{it.label}</span>}
        </React.Fragment>
      ))}
    </nav>
  );
}
