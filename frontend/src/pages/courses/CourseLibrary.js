import React, { useMemo, useState } from 'react';
import { LuBookOpen, LuClock, LuSearch, LuStar } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { courses as api } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { LANG_ICONS } from '../../utils/format';

export function CourseGlyph({ slug, name }) {
  const src = LANG_ICONS[slug];
  return src ? <img className="course-glyph" src={src} alt="" width="40" height="40" /> : <span className="course-glyph course-glyph-letter" aria-hidden="true">{name[0]}</span>;
}

export default function CourseLibrary() {
  const { toast } = useNotify();
  const { data, loading, error, reload, setData } = useAsync(() => api.list(), []);
  const [q, setQ] = useState('');
  const [onlyFav, setOnlyFav] = useState(false);
  const shown = useMemo(() => (data || []).filter((c) => c.name.toLowerCase().includes(q.toLowerCase()) && (!onlyFav || c.is_favorite)), [data, q, onlyFav]);

  const toggleFav = async (c) => {
    try { const r = await api.favorite(c.slug); setData(data.map((x) => (x.slug === c.slug ? { ...x, is_favorite: r.is_favorite } : x))); }
    catch (ex) { toast(errorMessage(ex), 'error'); }
  };

  return (
    <AppLayout title="Courses" subtitle="Six languages, nine chapters each. Pick one and your level shapes the rest.">
      <PageState loading={loading} error={error} onRetry={reload} label="Loading courses…" />
      {data && (
        <>
          <div className="toolbar">
            <div className="input-icon toolbar-search"><LuSearch aria-hidden="true" /><input className="input" type="search" placeholder="Search courses" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search courses" /></div>
            <button className="chip" aria-pressed={onlyFav} onClick={() => setOnlyFav(!onlyFav)}><LuStar aria-hidden="true" size={16} style={{ marginRight: 6 }} />Favorites</button>
          </div>
          <div className="grid-auto" style={{ '--min': '19rem' }}>
            {shown.map((c) => (
              <article key={c.slug} className="course-card" style={{ '--course': c.color }}>
                <div className="course-card-top">
                  <CourseGlyph slug={c.slug} name={c.name} />
                  <button className="icon-btn" aria-pressed={c.is_favorite} aria-label={c.is_favorite ? `Remove ${c.name} from favorites` : `Add ${c.name} to favorites`} onClick={() => toggleFav(c)}><LuStar fill={c.is_favorite ? 'currentColor' : 'none'} /></button>
                </div>
                <h2 className="course-card-title"><Link to={`/courses/${c.slug}`} className="stretched">{c.name}</Link></h2>
                <p className="muted clamp-3">{c.description}</p>
                <div className="course-card-foot">
                  <div className="cluster" style={{ '--gap': '1rem' }}>
                    <span className="meta"><LuBookOpen aria-hidden="true" />{c.chapters_count} chapters</span>
                    <span className="meta"><LuClock aria-hidden="true" />About {c.est_hours} hours</span>
                    {c.skill_level && <span className="badge badge-accent">{c.skill_level}</span>}
                  </div>
                  <div className="progress-line"><div className="meter" role="progressbar" aria-valuenow={c.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.name} progress`}><span style={{ width: `${c.progress}%` }} /></div><b>{c.progress}%</b></div>
                </div>
              </article>
            ))}
          </div>
          {shown.length === 0 && <div className="empty"><LuSearch aria-hidden="true" /><p>No course matches that search{onlyFav ? ' among your favorites' : ''}.</p></div>}
        </>
      )}
    </AppLayout>
  );
}
