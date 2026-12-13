import React, { useState } from 'react';
import { LuAward, LuBookOpen, LuCheck, LuClock, LuPlay, LuStar, LuTarget } from 'react-icons/lu';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { courses as api } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import ProgressRing from '../../components/ui/ProgressRing';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { CourseGlyph } from './CourseLibrary';

export default function CourseDetail() {
  const { courseId: slug } = useParams();
  const navigate = useNavigate();
  const { toast, reward } = useNotify();
  const { data: c, loading, error, reload, setData } = useAsync(() => api.detail(slug), [slug]);
  const [busy, setBusy] = useState(false);

  const fav = async () => {
    try { const r = await api.favorite(slug); setData({ ...c, is_favorite: r.is_favorite }); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  const claim = async () => {
    setBusy(true);
    try { const cert = await api.certificate(slug); reward(cert); toast('Certificate issued', 'badge'); navigate(`/certificate/${cert.code}`); }
    catch (e) { toast(errorMessage(e), 'error', 7000); } finally { setBusy(false); }
  };

  return (
    <AppLayout headless back={{ to: '/courses', label: 'Courses' }} crumbs={[{ label: 'Courses', to: '/courses' }, { label: c?.name || 'Course' }]} documentTitle={c?.name}>
      <PageState loading={loading} error={error} onRetry={reload} label="Loading chapters…" />
      {c && (
        <>
          <section className="course-hero" style={{ '--course': c.color }}>
            <div className="course-hero-copy">
              <div className="cluster"><CourseGlyph slug={c.slug} name={c.name} />{c.skill_level && <span className="badge badge-accent">Your level: {c.skill_level}</span>}</div>
              <h1>{c.name}</h1>
              <p className="muted">{c.description}</p>
              <div className="cluster" style={{ '--gap': '1.25rem' }}>
                <span className="meta"><LuBookOpen aria-hidden="true" />{c.chapters_count} chapters</span>
                <span className="meta"><LuClock aria-hidden="true" />About {c.est_hours} hours</span>
              </div>
              <div className="cluster mt-4 course-actions">
                <button className="btn btn-lg" onClick={() => navigate(`/courses/${slug}/${c.resume_chapter_id}`)}><LuPlay aria-hidden="true" />{c.started ? 'Resume' : 'Start course'}</button>
                <button className="btn btn-secondary" aria-pressed={c.is_favorite} onClick={fav}><LuStar aria-hidden="true" fill={c.is_favorite ? 'currentColor' : 'none'} />{c.is_favorite ? 'In favorites' : 'Add to favorites'}</button>
                <button className="btn btn-secondary" onClick={() => navigate(`/assessment?course=${slug}`)}><LuTarget aria-hidden="true" />Placement quiz</button>
                <button className="btn btn-secondary" onClick={claim} disabled={busy}><LuAward aria-hidden="true" />Get certificate</button>
              </div>
            </div>
            <div className="course-hero-progress"><ProgressRing value={c.progress} size="6.5rem" stroke={5} /><span>course complete</span></div>
          </section>

          <h2 className="section-h">Chapters</h2>
          <ol className="trail" role="list">
            {c.chapters.map((ch) => {
              const state = ch.percent >= 100 ? 'done' : ch.id === c.resume_chapter_id ? 'current' : ch.percent > 0 ? 'started' : 'todo';
              return (
                <li key={ch.id} className={`trail-item is-${state}`}>
                  <span className="trail-node" aria-hidden="true">{state === 'done' ? <LuCheck /> : ch.order}</span>
                  <Link className="trail-card" to={`/courses/${slug}/${ch.id}`}>
                    <div className="grow">
                      <h3>{ch.title}{state === 'current' && <span className="badge badge-accent">Up next</span>}</h3>
                      <p className="muted">{ch.summary}</p>
                    </div>
                    <div className="trail-progress"><div className="meter" aria-hidden="true"><span style={{ width: `${ch.percent}%` }} /></div><b>{ch.percent}%</b></div>
                  </Link>
                </li>
              );
            })}
          </ol>
          {c.resources.length > 0 && (
            <div className="mt-6"><h2 className="section-h">Read next to this course</h2><ul className="link-list">{c.resources.map((r) => <li key={r.slug}><Link to={`/resources/${r.slug}`}>{r.title}</Link></li>)}</ul></div>
          )}
        </>
      )}
    </AppLayout>
  );
}
