import React, { useState } from 'react';
import { LuSearch } from 'react-icons/lu';
import { Link, useParams } from 'react-router-dom';
import { resources } from '../../api';
import AppLayout from '../../components/layout/AppLayout';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import { fmtDate } from '../../utils/format';

export function Resources() {
  const [q, setQ] = useState('');
  const [tag, setTag] = useState('');
  const { data, loading, error, reload } = useAsync(() => resources.list({ q: q || undefined, tag: tag || undefined }), [q, tag]);
  const tags = [...new Set((data || []).flatMap((a) => a.tags))].sort();
  return (
    <AppLayout title="Articles" subtitle="Go deeper: debugging, algorithms, tools and career advice." documentTitle="Articles">
      <div className="toolbar">
        <div className="input-icon toolbar-search"><LuSearch aria-hidden="true" /><input className="input" type="search" placeholder="Search articles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search articles" /></div>
        <select className="select" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Filter by topic"><option value="">All topics</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>
      </div>
      <PageState loading={loading} error={error} onRetry={reload} />
      <div className="grid-auto" style={{ '--min': '19rem' }}>
        {(data || []).map((a) => (
          <article key={a.slug} className="panel article-card">
            <h2><Link className="stretched" to={`/resources/${a.slug}`}>{a.title}</Link></h2>
            <p className="muted">{a.summary}</p>
            <div className="cluster">{a.tags.map((t) => <span key={t} className="badge">{t}</span>)}<span className="faint">{a.reading_minutes} min read</span></div>
          </article>
        ))}
      </div>
    </AppLayout>
  );
}

function stripRepeatedTitle(body, title) {
  const m = body.match(/^#\s+(.+?)\r?\n+/);
  return m && m[1].trim().toLowerCase() === title.trim().toLowerCase() ? body.slice(m[0].length) : body;
}

export function ResourceDetail() {
  const { slug } = useParams();
  const { data, loading, error, reload } = useAsync(() => resources.detail(slug), [slug]);
  return (
    <AppLayout headless back={{ to: '/resources', label: 'Articles' }} width="wide" documentTitle={data?.title} crumbs={[{ label: 'Articles', to: '/resources' }, { label: data?.title || 'Article' }]}>
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && (
        <article className="article-page">
          <header className="article-head">
            {data.tags?.length > 0 && <div className="cluster">{data.tags.map((t) => <span key={t} className="badge badge-accent">{t}</span>)}</div>}
            <h1>{data.title}</h1>
            <p className="article-meta">{data.author} · {fmtDate(data.created_at)} · {data.reading_minutes} min read</p>
          </header>
          <div className="article-body"><Markdown content={stripRepeatedTitle(data.body_md, data.title)} /></div>
          <footer className="article-end">
            <div><b>Turn reading into practice.</b><p className="muted">Pick a chapter and apply this against real tests, with feedback on every attempt.</p></div>
            <div className="cluster"><Link className="btn" to="/courses">Browse courses</Link><Link className="btn btn-secondary" to="/resources">More articles</Link></div>
          </footer>
        </article>
      )}
    </AppLayout>
  );
}
