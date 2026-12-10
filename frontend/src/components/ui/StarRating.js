import React from 'react';
import { FaStar } from 'react-icons/fa';

export default function StarRating({ value = 0, max = 5 }) {
  return (
    <div className="exercise-rating" aria-label={`Difficulty ${value} of ${max}`}>
      {[...Array(max)].map((_, i) => <FaStar key={i} className={i < value ? 'star filled' : 'star'} />)}
    </div>
  );
}
