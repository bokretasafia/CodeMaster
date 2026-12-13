import React from 'react';
import { LuCheck } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { JOURNEY, journeyState } from '../../utils/flow';

/** Learn → Practice → Quiz → Revise. A real sequence, so it is drawn as one: nodes joined by a line. */
export default function ChapterJourney({ chapter, courseId, chapterId, current }) {
  const done = chapter ? journeyState(chapter) : {};
  return (
    <nav className="journey" aria-label="Chapter steps">
      {JOURNEY.map(({ key, label, suffix, icon: Icon }) => (
        <Link key={key} to={`/courses/${courseId}/${chapterId}${suffix}`} className={`journey-step ${done[key] ? 'is-done' : ''}`} aria-current={current === key ? 'step' : undefined}>
          <span className="journey-node" aria-hidden="true">{done[key] ? <LuCheck /> : <Icon />}</span>
          <span className="journey-label">{label}</span>
          {done[key] && <span className="sr-only">(completed)</span>}
        </Link>
      ))}
    </nav>
  );
}
