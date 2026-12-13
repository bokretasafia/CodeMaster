import React from 'react';

/** Circular progress (SVG). Colour comes from the design tokens. */
export default function ProgressRing({ value = 0, size = '3.75rem', stroke = 6, label }) {
  const r = 20; const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  return (
    <svg className="ring" style={{ '--size': size }} viewBox="0 0 48 48" role="img" aria-label={label || `${pct}% complete`}>
      <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(176,190,255,.18)" strokeWidth={stroke} />
      <circle cx="24" cy="24" r={r} fill="none" stroke={pct >= 100 ? 'var(--ok)' : 'var(--accent)'} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={c} strokeDashoffset={c - (pct / 100) * c} transform="rotate(-90 24 24)" style={{ transition: 'stroke-dashoffset .6s var(--ease)' }} />
      <text x="24" y="28.5" textAnchor="middle" fontSize="12.5" fill="currentColor">{pct}%</text>
    </svg>
  );
}
