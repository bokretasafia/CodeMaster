import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { resources } from '../../api';
import AppShell from '../../components/layout/AppShell';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import { fmtDate } from '../../utils/format';

export function Resources() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const { data, loading, error, reload } = useAsync(() => resources.list({ q: q || undefined, tag: tag || undefined }), [q, tag]);
  const tags = [...new Set((data || []).flatMap((a) => a.tags))].sort();
  return (
    <AppShell title="Resources" subtitle="Articles to go deeper: debugging, algorithms, tools and career advice.">
      <div className="cm-row">
        <input className="cm-search cm-search-light" type="search" placeholder="Search articles…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search articles" />
        <select className="cm-select" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filter by tag"><option value="">All topics</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <PageState loading={loading} error={error} onRetry={reload} />
      <div className="cm-grid">
        {(data || []).map((a) => (
          <article key={a.slug} className="cm-card cm-article-card" role="link" tabIndex={0} onClick={() => navigate(`/resources/${a.slug}`)} onKeyDown={(e) => e.key === 'Enter' && navigate(`/resources/${a.slug}`)}>
            <h3>{a.title}</h3><p>{a.summary}</p>
            <div className="cm-row">{a.tags.map((t) => <span key={t} className="cm-badge">{t}</span>)}<span className="cm-muted">{a.reading_minutes} min read</span></div>
          </article>
        ))}
      </div>
    </AppShell>
  );
}

export function ResourceDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(() => resources.detail(slug), [slug]);
  return (
    <AppShell title={data?.title || 'Article'} subtitle={data && `${data.author} · ${fmtDate(data.created_at)} · ${data.reading_minutes} min read`}
      actions={<button className="cm-btn cm-btn-ghost" onClick={() => navigate('/resources')}>← All articles</button>}>
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && <div className="cm-article"><Markdown content={data.body_md} /></div>}
    </AppShell>
  );
}
