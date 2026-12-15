import React from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { assessment, courses } from '../../api';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import { CourseGlyph } from '../courses/CourseLibrary';
import QuizView from './QuizView';

/** Skill assessment: pick a language (if not given), take the quiz, get a level + recommended chapter. */
export default function Placement() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const slug = params.get('course');
  const list = useAsync(() => (slug ? Promise.resolve(null) : courses.list()), [slug]);
  const quiz = useAsync(() => (slug ? assessment.placement(slug) : Promise.resolve(null)), [slug]);

  if (!slug) {
    return (
      <AppLayout title="Find your level" subtitle="Choose a language. A short quiz places you at the right chapter." back={{ to: '/dashboard', label: 'the dashboard' }} documentTitle="Skill assessment">
        <PageState loading={list.loading} error={list.error} onRetry={list.reload} />
        {list.data && (
          <>
            <div className="grid-auto" style={{ '--min': '15rem' }}>
              {list.data.map((c) => (
                <button key={c.slug} className="panel pick-card" onClick={() => setParams({ course: c.slug })}>
                  <CourseGlyph slug={c.slug} name={c.name} /><b>{c.name}</b><span className="muted">{c.chapters_count} chapters</span>
                </button>
              ))}
            </div>
            <p className="mt-5"><Link to="/dashboard">Skip for now</Link></p>
          </>
        )}
      </AppLayout>
    );
  }
  if (quiz.loading || quiz.error || !quiz.data) {
    return <AppLayout title="QUIZ for Level Determination" back={{ to: '/assessment', label: 'language choice' }}><PageState loading={quiz.loading || !quiz.error} error={quiz.error} onRetry={quiz.reload} label="Preparing your quiz…" /></AppLayout>;
  }
  return (
    <QuizView
      quiz={quiz.data} title="QUIZ for Level Determination" subtitle={`${quiz.data.course.name}: about ten minutes. It sets your level and your starting chapter.`}
      doneLabel="Start learning" back={{ to: '/assessment', label: 'language choice' }}
      onDone={(r) => navigate(r.recommended_chapter_id ? `/courses/${r.course_slug}/${r.recommended_chapter_id}` : '/dashboard')}
    />
  );
}
