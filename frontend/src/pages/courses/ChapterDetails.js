import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { courses as api } from '../../api';
import { errorMessage } from '../../api/client';
import Navbar from '../../components/layout/Navbar';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function ChapterDetails() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const { toast } = useNotify();
  const { data: ch, loading, error, reload, setData } = useAsync(() => api.chapter(chapterId), [chapterId]);
  useDocumentTitle(ch?.title || 'Chapter');
  const go = (suffix) => () => navigate(`/courses/${courseId}/${chapterId}${suffix}`);

  const save = async () => {
    try { const r = await api.saveChapter(chapterId); setData({ ...ch, is_saved: r.is_saved }); toast(r.is_saved ? 'Module saved' : 'Removed from saved modules'); }
    catch (e) { toast(errorMessage(e), 'error'); }
  };

  return (
    <div>
      <Navbar />
      <PageState loading={loading} error={error} onRetry={reload} dark label="Loading..." />
      {ch && (
        <div className="chapter-details-container">
          <div className="cm-chapter-head">
            <h2>{ch.title}</h2>
            <p>{ch.progress.percent}% complete · level {ch.progress.level} · {ch.progress.completed}/{ch.progress.total} exercises passed</p>
            <button className="cm-btn cm-btn-ghost-light" onClick={save} aria-pressed={ch.is_saved}>{ch.is_saved ? '★ Saved' : '☆ Save module'}</button>
          </div>
          <div className="cm-option-grid">
          <div className="chapter-option" role="button" tabIndex={0} onClick={go('/content')}>Lecture Content</div>
          <div className="chapter-option" role="button" tabIndex={0} onClick={go('/exercises')}>Exercises</div>
          <div className="chapter-option" role="button" tabIndex={0} onClick={go('/quiz')}>Chapter Quiz{ch.quiz_taken ? ' ✓' : ''}</div>
          <div className="chapter-option" role="button" tabIndex={0} onClick={go('/revision')}>Revision &amp; AI Assistant</div>
          </div>
          <div className="cm-chapter-nav">
            {ch.prev_id && <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/courses/${courseId}/${ch.prev_id}`)}>← Previous chapter</button>}
            <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/courses/${courseId}`)}>All chapters</button>
            {ch.next_id && <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/courses/${courseId}/${ch.next_id}`)}>Next chapter →</button>}
          </div>
        </div>
      )}
    </div>
  );
}
