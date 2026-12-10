import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { courses as api } from '../../api';
import Navbar from '../../components/layout/Navbar';
import { PageState } from '../../components/ui/PageState';
import StarRating from '../../components/ui/StarRating';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { EXERCISE_TYPES } from '../../utils/format';

/** Exercise explorer for one chapter: filter by type, difficulty and status. */
export default function ExerciseList() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const [f, setF] = useState({ type: '', difficulty: '', status: '' });
  const { data, loading, error, reload } = useAsync(() => api.exercises(chapterId, Object.fromEntries(Object.entries(f).filter(([, v]) => v))), [chapterId, f.type, f.difficulty, f.status]);
  useDocumentTitle('Exercises');

  return (
    <div className="exercises-page">
      <Navbar />
      <div className="cm-toolbar cm-toolbar-center">
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} aria-label="Filter by type">
          <option value="">All types</option>
          {Object.entries(EXERCISE_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })} aria-label="Filter by difficulty">
          <option value="">Any difficulty</option>
          {[1, 2, 3, 4, 5].map((d) => <option key={d} value={d}>{'★'.repeat(d)}</option>)}
        </select>
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} aria-label="Filter by status">
          <option value="">All</option><option value="todo">To do</option><option value="completed">Completed</option>
        </select>
        <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/community/new?chapter=${chapterId}`)}>＋ Propose an exercise</button>
      </div>
      {data && <p className="cm-center-note">Showing exercises for your current level: <b>{data.level}</b>. Pass a chapter quiz to change it.</p>}
      <PageState loading={loading} error={error} onRetry={reload} dark label="Preparing exercises…" />
      {data && (
        <div className="exercises-container">
          {data.exercises.length > 0 ? data.exercises.map((e) => (
            <div key={e.id} className={`exercise-card${e.completed ? ' cm-done' : ''}`} role="link" tabIndex={0}
              onClick={() => navigate(`/courses/${courseId}/${chapterId}/exercises/${e.id}`)} onKeyDown={(ev) => ev.key === 'Enter' && navigate(`/courses/${courseId}/${chapterId}/exercises/${e.id}`)}>
              <div className="exercise-header">
                <div className="exercise-title">{e.name}</div>
                <StarRating value={e.difficulty} />
              </div>
              <div className="cm-card-meta">{e.type_label}{e.origin === 'community' ? ' · community' : ''}{e.best_score != null ? ` · best ${e.best_score}%${e.completed ? ' ✓' : ''}` : ''}</div>
            </div>
          )) : <div className="no-exercises">No exercises match these filters</div>}
        </div>
      )}
    </div>
  );
}
