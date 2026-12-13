import React from 'react';
import { LuArrowLeft, LuArrowRight, LuStar } from 'react-icons/lu';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { courses as api } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import ChapterJourney from '../../components/ui/ChapterJourney';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { JOURNEY, journeyState, recommendNext } from '../../utils/flow';

const COPY = {
  learn: (ch) => (ch.progress.lecture_done ? 'Read. You can re-read it any time.' : 'Read the lesson, run the examples and ask the AI.'),
  practice: (ch) => `${ch.progress.completed} of ${ch.progress.total || 9} exercises passed.`,
  quiz: (ch) => (ch.quiz_taken ? `Best score ${ch.progress.quiz_best ?? 0}%.` : 'Five questions that set your difficulty for this chapter.'),
  revise: () => 'Cheat-sheet, key concepts and an AI assistant for this chapter.',
};

export default function ChapterDetails() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const { toast } = useNotify();
  const { data: ch, loading, error, reload, setData } = useAsync(() => api.chapter(chapterId), [chapterId]);

  const save = async () => {
    try { const r = await api.saveChapter(chapterId); setData({ ...ch, is_saved: r.is_saved }); toast(r.is_saved ? 'Saved to your profile' : 'Removed from saved modules'); }
    catch (e) { toast(errorMessage(e), 'error'); }
  };
  const next = ch ? recommendNext(ch, courseId, chapterId) : null;
  const done = ch ? journeyState(ch) : {};

  return (
    <AppLayout
      headless back={{ to: `/courses/${courseId}`, label: ch?.course.name }}
      crumbs={[{ label: 'Courses', to: '/courses' }, { label: ch?.course.name || 'Course', to: `/courses/${courseId}` }, { label: ch?.title || 'Chapter' }]} documentTitle={ch?.title}
    >
      <PageState loading={loading} error={error} onRetry={reload} />
      {ch && (
        <>
          <div className="page-head">
            <div>
              <p className="faint">Chapter {ch.order} of {ch.course.name}</p>
              <h1>{ch.title}</h1>
              <p>{ch.summary}</p>
              <div className="chips mt-4">{ch.topics.map((t) => <span key={t} className="badge">{t}</span>)}</div>
            </div>
            <div className="page-actions">
              <button className="btn btn-secondary" aria-pressed={ch.is_saved} onClick={save}><LuStar aria-hidden="true" fill={ch.is_saved ? 'currentColor' : 'none'} />{ch.is_saved ? 'Saved' : 'Save module'}</button>
            </div>
          </div>

          <div className="panel resume">
            <div className="grow">
              <h2>{ch.progress.percent === 0 ? 'Start here' : `${ch.progress.percent}% of this chapter is done`}</h2>
              <p className="muted">Your level here: {ch.progress.level}.</p>
              <div className="meter mt-4" role="progressbar" aria-valuenow={ch.progress.percent} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${ch.progress.percent}%` }} /></div>
            </div>
            <Link className="btn btn-lg" to={ch.progress.lecture_done ? next.primary.to : `/courses/${courseId}/${chapterId}/content`}>
              {ch.progress.lecture_done ? next.primary.label : 'Start the lesson'}
            </Link>
          </div>

          <h2 className="section-h">The four steps</h2>
          <ChapterJourney chapter={ch} courseId={courseId} chapterId={chapterId} />
          <div className="grid-2 mt-5">
            {JOURNEY.map(({ key, label, suffix, icon: Icon }) => (
              <Link key={key} className={`step-card ${done[key] ? 'is-done' : ''}`} to={`/courses/${courseId}/${chapterId}${suffix}`}>
                <Icon aria-hidden="true" />
                <div><h3>{label === 'Revise' ? 'Revision and AI assistant' : label === 'Learn' ? 'Lecture' : label === 'Practice' ? 'Exercises' : 'Chapter quiz'}</h3><p className="muted">{COPY[key](ch)}</p></div>
                {done[key] && <span className="badge badge-ok">Done</span>}
              </Link>
            ))}
          </div>

          <div className="cluster cluster-between mt-6">
            {ch.prev_id ? <button className="btn btn-secondary" onClick={() => navigate(`/courses/${courseId}/${ch.prev_id}`)}><LuArrowLeft aria-hidden="true" />Previous chapter</button> : <span />}
            {ch.next_id && <button className="btn btn-secondary" onClick={() => navigate(`/courses/${courseId}/${ch.next_id}`)}>Next chapter<LuArrowRight aria-hidden="true" /></button>}
          </div>
        </>
      )}
    </AppLayout>
  );
}
