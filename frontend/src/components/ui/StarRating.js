import React from 'react';
import { LuStar } from 'react-icons/lu';

/** Difficulty 1-5 shown as stars. */
export default function StarRating({ value = 0, max = 5 }) {
  return (
    <span className="difficulty" role="img" aria-label={`Difficulty ${value} of ${max}`}>
      {[...Array(max)].map((_, i) => <LuStar key={i} aria-hidden="true" className={i < value ? 'on' : ''} />)}
    </span>
  );
}
