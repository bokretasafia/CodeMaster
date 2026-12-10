import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { courses as api } from '../../api';
import { errorMessage } from '../../api/client';
import CircularProgress from '../../components/ui/CircularProgress';
import Navbar from '../../components/layout/Navbar';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function CourseLibrary() {
  const navigate = useNavigate();
  const { toast } = useNotify();
  const { data, loading, error, reload, setData } = useAsync(() => api.list(), []);
  const [q, setQ] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  useDocumentTitle('Courses');

  const shown = useMemo(() => (data || []).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) && (!onlyFav || c.is_favorite)), [data, q, onlyFav]);

  const toggleFav = async (e, c) => {
    e.stopPropagation();
    try {
      const r = await api.favorite(c.slug);
      setData(data.map((x) => (x.slug === c.slug ? { ...x, is_favorite: r.is_favorite } : x)));
    } catch (ex) { toast(errorMessage(ex), 'error'); }
  };

  return (
    <div className="app">
      <Navbar />
      <PageState loading={loading} error={error} onRetry={reload} dark label="Loading courses..." />
      {data && (
        <div className="courses-container">
          <div className="cm-toolbar">
            <input className="cm-search" type="search" placeholder="Search courses…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search courses" />
            <label className="cm-check"><input type="checkbox" checked={onlyFav} onChange={(e) => setOnlyFav(e.target.checked)} /> ★ Favorites only</label>
          </div>
          <div className="courses-page">
            {shown.map((c) => (
              <div key={c.slug} className="course-card" role="link" tabIndex={0} onClick={() => navigate(`/courses/${c.slug}`)}
                onKeyDown={(e) => e.key === 'Enter' && navigate(`/courses/${c.slug}`)}>
                <div className="card-content">
                  <div className="title">{c.name}{c.has_certificate && ' 🎓'}</div>
                  <p className="description">{c.description}</p>
                  <div className="cm-card-meta">{c.chapters_count} chapters · ~{c.est_hours}h{c.skill_level ? ` · ${c.skill_level}` : ''}</div>
                </div>
                <div className="progress-container"><CircularProgress percentage={c.progress} /></div>
                <button className={`cm-fav ${c.is_favorite ? 'on' : ''}`} onClick={(e) => toggleFav(e, c)} aria-label={c.is_favorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={c.is_favorite}>★</button>
              </div>
            ))}
            {shown.length === 0 && <div className="no-exercises">No courses match your search.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
