import React from 'react';

/* Bespoke 24px glyphs drawn for CodeMaster. Each has one motion part (.g-a) that
   wakes up when its nav item is hovered or active. */
const GLYPHS = {
  dashboard: (
    <>
      <rect x="3.5" y="3.5" width="7.4" height="7.4" rx="2.1" />
      <rect x="13.1" y="3.5" width="7.4" height="7.4" rx="2.1" className="g-b" />
      <rect x="3.5" y="13.1" width="7.4" height="7.4" rx="2.1" className="g-b" />
      <circle cx="16.8" cy="16.8" r="3.7" strokeDasharray="2.6 2.1" className="g-a" />
      <circle cx="16.8" cy="16.8" r="1.15" fill="currentColor" stroke="none" className="g-a2" />
    </>
  ),
  courses: (
    <>
      <path d="M12 6.6C10.2 5.2 7.7 4.5 4.4 4.5v13c3.3 0 5.8.7 7.6 2.1 1.8-1.4 4.3-2.1 7.6-2.1v-13c-3.3 0-5.8.7-7.6 2.1Z" />
      <path d="M12 6.6v13" />
      <path d="M8 9.4c.9 0 1.7.2 2.4.5M8 12.5c.9 0 1.7.2 2.4.5" className="g-a" />
      <path d="M16 9.4c-.6-.2-1.2-.3-1.9-.4" className="g-b" />
    </>
  ),
  path: (
    <>
      <path d="M5.2 19.2c0-4.4 4.4-4.4 6.4-6.8 2-2.5 3.6-5.3 7-5.6" strokeDasharray="3.4 2.4" className="g-a" />
      <circle cx="5.2" cy="19.2" r="2" />
      <path d="M16.4 4.2 19.8 6.8l-3 2.8" className="g-b" />
      <circle cx="11.9" cy="12" r="1.25" fill="currentColor" stroke="none" />
    </>
  ),
  tutor: (
    <>
      <rect x="4" y="7.6" width="16" height="12.2" rx="4.6" />
      <path d="M12 7.6V4.6" className="g-a" />
      <circle cx="12" cy="3.6" r="1.35" fill="currentColor" stroke="none" className="g-a2" />
      <circle cx="9" cy="13.1" r="1.25" fill="currentColor" stroke="none" className="g-eye" />
      <circle cx="15" cy="13.1" r="1.25" fill="currentColor" stroke="none" className="g-eye" />
      <path d="M9.4 16.5h5.2" className="g-b" />
    </>
  ),
  articles: (
    <>
      <path d="M6.2 3.8h7.6L18.8 8.8v11.4H6.2Z" />
      <path d="M13.8 3.8v5h5" />
      <path d="M9 12.4h6.2M9 15.5h4.2" className="g-a" />
      <path d="M9 9.1h2.3" className="g-b" />
    </>
  ),
  challenges: (
    <>
      <circle cx="12" cy="12" r="7.7" />
      <circle cx="12" cy="12" r="3.5" strokeDasharray="2.4 2" className="g-a" />
      <path d="M12 2.7v2.4M12 18.9v2.4M2.7 12h2.4M18.9 12h2.4" className="g-b" />
      <circle cx="12" cy="12" r="0.95" fill="currentColor" stroke="none" />
    </>
  ),
  tools: (
    <>
      <path d="M12 2.9 19.8 7.4v9.2L12 21.1 4.2 16.6V7.4Z" className="g-a" />
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 8.8v6.4M8.8 12h6.4" className="g-b" />
    </>
  ),
  progress: (
    <>
      <path d="M4 20h16" opacity="0.6" />
      <rect x="5.1" y="12.8" width="3.3" height="5.4" rx="1.2" className="pr pr-1" />
      <rect x="10.35" y="9.8" width="3.3" height="8.4" rx="1.2" className="pr pr-2" />
      <rect x="15.6" y="6.4" width="3.3" height="11.8" rx="1.2" className="pr pr-3" />
      <path d="M18.6 3.4v1.9M17.65 4.35h1.9" className="g-a" />
    </>
  ),
  leaderboard: (
    <>
      <path d="M4.6 18.4h14.8" opacity="0.6" />
      <path d="M5.7 16.6 3.9 8l4.8 3.4L12 5.2l3.3 6.2 4.8-3.4-1.8 8.6Z" className="g-a" />
      <circle cx="12" cy="3.6" r="1.15" fill="currentColor" stroke="none" className="g-b" />
    </>
  ),
  profile: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="5.2" className="g-a" />
      <circle cx="12" cy="10.1" r="2.65" />
      <path d="M7.7 17.4c.9-2.1 2.4-3.2 4.3-3.2s3.4 1.1 4.3 3.2" />
    </>
  ),
  settings: (
    <>
      <path d="M5 7.2h8.8M17.4 7.2h1.8M5 12h1.6M10.2 12h8.9M5 16.8h5.2M13.6 16.8h5.5" opacity="0.85" />
      <circle cx="15.6" cy="7.2" r="1.9" className="g-a" />
      <circle cx="8" cy="12" r="1.9" className="g-b" />
      <circle cx="11.4" cy="16.8" r="1.9" className="g-c" />
    </>
  ),
  mentor: (
    <>
      <path d="M2.9 9.4 12 4.9l9.1 4.5L12 14Z" />
      <path d="M6.6 11.7v4c0 1.4 2.4 2.7 5.4 2.7s5.4-1.3 5.4-2.7v-4.1" className="g-a" />
      <path d="M21 9.7v5.1" className="g-b" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M3.6 12h16.8M12 3.6c2.4 2.3 3.6 5.1 3.6 8.4s-1.2 6.1-3.6 8.4c-2.4-2.3-3.6-5.1-3.6-8.4S9.6 5.9 12 3.6Z" />
      <circle cx="17.9" cy="6.3" r="1.45" fill="currentColor" stroke="none" className="g-a" />
    </>
  ),
  logout: (
    <>
      <path d="M9.6 4.2H6.2a2 2 0 0 0-2 2v11.6a2 2 0 0 0 2 2h3.4" />
      <path d="M9.8 12h10.1M16.2 8.1 20.1 12l-3.9 3.9" className="g-a" />
    </>
  ),
};

export function NavGlyph({ name, className = '' }) {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      className={`glyph glyph-${name} ${className}`.trim()}
    >
      {GLYPHS[name] || GLYPHS.dashboard}
    </svg>
  );
}

export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <rect x="4.2" y="11.4" width="3.2" height="8" rx="1.6" fill="currentColor" className="bm-bar bm-1" />
        <rect x="10.4" y="5.2" width="3.2" height="14.2" rx="1.6" fill="currentColor" className="bm-bar bm-2" />
        <rect x="16.6" y="8.6" width="3.2" height="10.8" rx="1.6" fill="currentColor" className="bm-bar bm-3" />
        <circle cx="18.4" cy="4.4" r="1.7" fill="currentColor" className="bm-spark" />
      </svg>
    </span>
  );
}
