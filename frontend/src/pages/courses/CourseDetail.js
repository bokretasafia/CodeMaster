import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { courses as api } from '../../api';
import { errorMessage } from '../../api/client';
import Navbar from '../../components/layout/Navbar';
import CircularProgress from '../../components/ui/CircularProgress';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function CourseDetail() {
  const { courseId: slug } = useParams();
  const navigate = useNavigate();
  const { toast, reward } = useNotify();
  const { data: c, loading, error, reload, setData } = useAsync(() => api.detail(slug), [slug]);
  const [busy, setBusy] = useState(false);
  useDocumentTitle(c?.name || 'Course');

  const fav = async () => {
    try { const r = await api.favorite(slug); setData({ ...c, is_favorite: r.is_favorite }); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  const claim = async () => {
    setBusy(true);
    try {
      const cert = await api.certificate(slug);
      reward(cert);
      toast('🎓 Certificate issued!', 'badge');
      navigate(`/certificate/${cert.code}`);
    } catch (e) { toast(errorMessage(e), 'error', 7000); } finally { setBusy(false); }
  };

  return (
    <div>
      <Navbar />
      <PageState loading={loading} error={error} onRetry={reload} dark label="Loading chapters..." />
      {c && (
        <>
          <div className="cm-overview">
            <div className="cm-overview-main">
              <h1>{c.name}</h1>
              <p>{c.description}</p>
              <div className="cm-stats-row">
                <span>📚 {c.chapters_count} chapters</span><span>⏱ ~{c.est_hours}h</span>
                {c.skill_level && <span>🎯 Your level: {c.skill_level}</span>}
              </div>
              <div className="cm-actions">
                <button className="cm-btn" onClick={() => navigate(`/courses/${slug}/${c.resume_chapter_id}`)}>{c.started ? '▶ Resume' : '▶ Start course'}</button>
                <button className={`cm-btn cm-btn-ghost-light ${c.is_favorite ? 'on' : ''}`} onClick={fav} aria-pressed={c.is_favorite}>{c.is_favorite ? '★ In favorites' : '☆ Add to favorites'}</button>
                <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/assessment?course=${slug}`)}>Take placement quiz</button>
                <button className="cm-btn cm-btn-ghost-light" onClick={claim} disabled={busy}>🎓 Get certificate</button>
              </div>
              {c.resources.length > 0 && <p className="cm-related">Read: {c.resources.map((r, i) => (<React.Fragment key={r.slug}>{i > 0 && ' · '}<a href={`/resources/${r.slug}`} onClick={(e) => { e.preventDefault(); navigate(`/resources/${r.slug}`); }}>{r.title}</a></React.Fragment>))}</p>}
            </div>
            <CircularProgress percentage={c.progress} />
          </div>
          <div className="chapters-container">
            <div className="chapters-page">
              {c.chapters.map((ch) => (
                <div key={ch.id} className="chapter-card" role="link" tabIndex={0} title={ch.summary}
                  onClick={() => navigate(`/courses/${slug}/${ch.id}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/courses/${slug}/${ch.id}`)}>
                  <span>{ch.title}</span>
                  <div className="progress-container"><CircularProgress percentage={ch.percent} /></div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
