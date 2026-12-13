import React, { useEffect, useState } from 'react';
import { tools } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import AppLayout from '../../components/layout/AppLayout';
import Markdown from '../../components/ui/Markdown';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { LANGUAGES } from '../../utils/format';

function HttpTab({ presets }) {
  const { toast } = useNotify();
  const [r, setR] = useState({ method: 'GET', url: '', headers: '', body: '' });
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const preset = (p) => setR({ method: p.method, url: p.url, headers: p.headers ? JSON.stringify(p.headers, null, 2) : '', body: p.body || '' });
  const send = async () => {
    let headers = {};
    if (r.headers.trim()) { try { headers = JSON.parse(r.headers); } catch { return toast('Headers must be valid JSON, e.g. {"Accept": "application/json"}', 'error', 6000); } }
    setBusy(true); setRes(null);
    try { setRes(await tools.http({ method: r.method, url: r.url, headers, body: r.body })); } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  return (
    <div>
      <div className="chips">{presets.map((p) => <button key={p.name} className="chip" onClick={() => preset(p)}>{p.name}</button>)}</div>
      <div className="cluster">
        <select className="select" value={r.method} onChange={(e) => setR({ ...r, method: e.target.value })} aria-label="Method">{['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD'].map((m) => <option key={m}>{m}</option>)}</select>
        <input className="input grow" placeholder="https://api.example.com/items" value={r.url} onChange={(e) => setR({ ...r, url: e.target.value })} aria-label="URL" />
        <button className="btn" onClick={send} disabled={busy || !r.url}>{busy ? 'Sending…' : 'Send'}</button>
      </div>
      <div className="grid-2">
        <label>Headers (JSON)<textarea className="input mono" rows={4} value={r.headers} onChange={(e) => setR({ ...r, headers: e.target.value })} /></label>
        <label>Body<textarea className="input mono" rows={4} value={r.body} onChange={(e) => setR({ ...r, body: e.target.value })} /></label>
      </div>
      <p className="muted">Requests are sent from the CodeMaster server. Private and internal addresses are blocked.</p>
      {res && (
        <div className="panel">
          <div className="cluster"><span className={`badge ${res.status < 400 ? '' : 'badge-warn'}`}>{res.status} {res.reason}</span><span className="muted">{res.time_ms} ms, {res.size} bytes{res.truncated && ' (truncated)'}</span></div>
          <details><summary>Response headers</summary><pre className="cm-output-pre">{Object.entries(res.headers).map(([k, v]) => `${k}: ${v}`).join('\n')}</pre></details>
          <pre className="cm-output-pre cm-body">{res.json ? JSON.stringify(res.json, null, 2) : res.body}</pre>
        </div>
      )}
    </div>
  );
}

function SqlTab() {
  const { toast } = useNotify();
  const sets = useAsync(() => tools.datasets(), []);
  const [dataset, setDataset] = useState('students');
  const [query, setQuery] = useState('SELECT s.name, c.title, e.score\nFROM enrollments e\nJOIN students s ON s.id = e.student_id\nJOIN courses c ON c.id = e.course_id\nORDER BY e.score DESC;');
  const [setup, setSetup] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const run = async () => { setBusy(true); try { setRes(await tools.sql({ dataset, setup, query })); } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); } };
  return (
    <div>
      <div className="cluster"><label>Dataset <select className="select" value={dataset} onChange={(e) => { setDataset(e.target.value); setRes(null); }}>{(sets.data || [{ key: 'students' }]).map((d) => <option key={d.key}>{d.key}</option>)}</select></label>
        <button className="btn" onClick={run} disabled={busy}>Run SQL</button></div>
      <CodeEditor value={query} onChange={setQuery} language="sql" minHeight={140} onRun={run} />
      <details><summary>Extra setup SQL (create your own tables)</summary><textarea className="input mono" rows={4} value={setup} onChange={(e) => setSetup(e.target.value)} placeholder="CREATE TABLE notes(id INTEGER, text TEXT); INSERT INTO notes VALUES (1, 'hi');" /></details>
      {res?.error && <div className="cm-output cm-output-fail"><pre className="cm-output-pre cm-output-err">{res.error}</pre></div>}
      {res?.results.map((t, i) => (
        <div key={i} className="table-wrap">{t.columns.length ? (
          <table className="table"><thead><tr>{t.columns.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{t.rows.map((row, k) => <tr key={k}>{row.map((v, j) => <td key={j}>{v === null ? <i>NULL</i> : String(v)}</td>)}</tr>)}</tbody></table>
        ) : <p className="muted">Done. {t.rowcount} row(s) affected.</p>}{t.truncated && <p className="muted">Showing the first 200 rows.</p>}</div>
      ))}
      {res && <p className="muted">{res.time_ms} ms. Tables: {res.tables.map((t) => `${t.name}(${t.columns.map((c) => c.name).join(', ')})`).join(' · ')}</p>}
    </div>
  );
}

function LibrariesTab({ libraries }) {
  const { toast } = useNotify();
  const [lang, setLang] = useState('python');
  const [md, setMd] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setMd(''), [lang]);
  const explain = async (lib) => { setBusy(true); try { setMd((await tools.explainLibrary({ library: lib.name, language: lang })).markdown); } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); } };
  return (
    <div>
      <div className="cluster"><select className="select" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select></div>
      <div className="grid-auto">{(libraries[lang] || []).map((l) => (
        <div key={l.name} className="panel"><b>{l.name}</b><p>{l.purpose}</p><code>{l.install}</code><Markdown content={'```' + lang + '\n' + l.example + '\n```'} />
          <button className="btn btn-secondary" disabled={busy} onClick={() => explain(l)}>Explain with AI</button></div>))}</div>
      {md && <div className="panel"><Markdown content={md} /></div>}
    </div>
  );
}

export default function ApiTools() {
  const [tab, setTab] = useState('http');
  const { data } = useAsync(() => tools.libraries(), []);
  return (
    <AppLayout title="API and SQL lab" subtitle="Test HTTP APIs, work with a SQL database and explore the libraries of each language." back={{ to: '/tools', label: 'All tools' }} width="wide">
      <div className="tabs" role="tablist">{[['http', 'HTTP requests'], ['sql', 'SQL database'], ['libs', 'Libraries']].map(([k, l]) => <button key={k} className="tab" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}</div>
      {tab === 'http' && <HttpTab presets={data?.presets || []} />}
      {tab === 'sql' && <SqlTab />}
      {tab === 'libs' && data && <LibrariesTab libraries={data.libraries} />}
    </AppLayout>
  );
}
