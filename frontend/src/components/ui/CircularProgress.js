import React from 'react';

const CircularProgress = ({ percentage = 0 }) => {
  const radius = 25;
  const strokeWidth = 5;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, percentage));
  const offset = circumference - (pct / 100) * circumference;
  return (
    <svg width="70" height="70" viewBox="0 0 60 60" className="progress-circle" role="img" aria-label={`${pct}% complete`}>
      <circle cx="30" cy="30" r={radius} fill="none" stroke="#e0e0e0" strokeWidth={strokeWidth} />
      <circle cx="30" cy="30" r={radius} fill="none" stroke="rgb(3,19,68)" strokeWidth={strokeWidth} strokeDasharray={circumference}
        strokeDashoffset={offset} strokeLinecap="round" transform="rotate(-90 30 30)" />
      <text x="30" y="35" textAnchor="middle" fontSize="14" fill="rgb(3,19,68)" fontWeight="bold">{pct}%</text>
    </svg>
  );
};
export default CircularProgress;
