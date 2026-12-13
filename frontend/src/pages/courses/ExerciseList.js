import React, { useState } from 'react';
import { LuCircle, LuCircleCheck, LuPlus } from 'react-icons/lu';
import { Link, useParams } from 'react-router-dom';
import { courses as api } from '../../api';
import AppLayout from '../../components/layout/AppLayout';
import ChapterJourney from '../../components/ui/ChapterJourney';
import { PageState } from '../../components/ui/PageState';
import StarRating from '../../components/ui/StarRating';
import useAsync from '../../hooks/useAsync';
import { EXERCISE_TYPES } from '../../utils/format';

/** Exercise explorer for one chapter: filter by type, difficulty and status. */
export default function ExerciseList() {
  const { courseId, chapterId } = useParams();
  const [f, setF] = useState({ type: '', difficulty: '', status: '' });
  const { data, loading, error, reload } = useAsync(() => api.exercises(chapterId, Object.fromEntries(Object.entries(f).filter(([, v]) => v))), [chapterId, f.type, f.difficulty, f.status]);
  const { data: ch } = useAsync(() => api.chapter(chapterId), [chapterId]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const done = data ? data.exercises.filter((e) => e.completed).length : 0;

  return (
    <AppLayout
      title="Exercises" subtitle={data ? `${data.chapter.title}. ${done} of ${data.exercises.length} shown are passed. Your level here is ${data.level}.` : undefined}
      back={{ to: `/courses/${courseId}/${chapterId}`, label: 'the chapter' }} documentTitle="Exercises"
      crumbs={[{ label: 'Courses', to: '/courses' }, { label: data?.chapter.course || 'Course', to: `/courses/${courseId}` }, { label: data?.chapter.title || 'Chapter', to: `/courses/${courseId}/${chapterId}` }, { label: 'Exercises' }]}
      actions={<Link className="btn btn-secondary" to={`/community/new?chapter=${chapterId}`}><LuPlus aria-hidden="true" />Propose an exercise</Link>}
    >
      <ChapterJourney chapter={ch} courseId={courseId} chapterId={chapterId} current="practice" />
      <div className="toolbar mt-5">
        <select className="select" value={f.type} onChange={set('type')} aria-label="Filter by type"><option value="">All types</option>{Object.entries(EXERCISE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <select className="select" value={f.difficulty} onChange={set('difficulty')} aria-label="Filter by difficulty"><option value="">Any difficulty</option>{[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{d} of 5</option>)}</select>
        <select className="select" value={f.status} onChange={set('status')} aria-label="Filter by status"><option value="">All</option><option value="todo">To do</option><option value="completed">Passed</option></select>
      </div>
      <PageState loading={loading} error={error} onRetry={reload} label="Preparing exercises…" />
      {data && (data.exercises.length ? (
        <ul className="exercise-list" role="list">
          {data.exercises.map((e) => (
            <li key={e.id}>
              <Link className={`exercise-row ${e.completed ? 'is-done' : ''}`} to={`/courses/${courseId}/${chapterId}/exercises/${e.id}`}>
                <span className="exercise-status" aria-hidden="true">{e.completed ? <LuCircleCheck /> : <LuCircle />}</span>
                <span className="grow"><b>{e.name}</b><br /><span className="faint">{e.type_label}{e.origin === 'community' ? ', by the community' : ''}</span></span>
                {e.best_score != null && <span className={`badge ${e.completed ? 'badge-ok' : 'badge-warn'}`}>Best {e.best_score}%</span>}
                <StarRating value={e.difficulty} />
              </Link>
            </li>
          ))}
        </ul>
      ) : <div className="empty"><p>No exercises match these filters.</p></div>)}
    </AppLayout>
  );
}
