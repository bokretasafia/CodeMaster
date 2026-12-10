import React from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { assessment, courses } from '../../api';
import Navbar from '../../components/layout/Navbar';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import QuizView from './QuizView';

/** Skill assessment: pick a language (if not given), take the quiz, get a level + recommended chapter. */
export default function Placement() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const slug = params.get('course');
  useDocumentTitle('Skill assessment');
  const list = useAsync(() => (slug ? Promise.resolve(null) : courses.list()), [slug]);
  const quiz = useAsync(() => (slug ? assessment.placement(slug) : Promise.resolve(null)), [slug]);

  if (!slug) {
    return (
      <div className="app"><Navbar />
        <PageState loading={list.loading} error={list.error} onRetry={list.reload} dark />
        {list.data && (
          <div className="courses-container">
            <h1 className="cm-center-title">Which language do you want to be assessed in?</h1>
            <div className="courses-page">
              {list.data.map((c) => (
                <div key={c.slug} className="course-card" role="button" tabIndex={0} onClick={() => setParams({ course: c.slug })} onKeyDown={(e) => e.key === 'Enter' && setParams({ course: c.slug })}>
                  <div className="card-content"><div className="title">{c.name}</div><p className="description">A short quiz finds your level and a good chapter to start with.</p></div>
                </div>
              ))}
            </div>
            <p className="cm-center-note"><a href="/dashboard" onClick={(e) => { e.preventDefault(); navigate('/dashboard'); }}>Skip for now</a></p>
          </div>
        )}
      </div>
    );
  }
  if (quiz.loading || quiz.error) return <div className="app"><Navbar /><PageState loading={quiz.loading} error={quiz.error} onRetry={quiz.reload} dark label="Preparing your quiz…" /></div>;
  return <QuizView quiz={quiz.data} title="QUIZ for Level Determination" doneLabel="Start learning"
    onDone={(r) => navigate(r.recommended_chapter_id ? `/courses/${r.course_slug}/${r.recommended_chapter_id}` : '/dashboard')} />;
}
