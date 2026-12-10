import React, { useEffect, useRef, useState } from 'react';
import { sandbox } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import AppShell from '../../components/layout/AppShell';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { LANGUAGES, STARTERS } from '../../utils/format';

export default function Playground() {
  const { toast } = useNotify();
  const [lang, setLang] = useState('python');
  const [code, setCode] = useState(STARTERS.python);
  const [stdin, setStdin] = useState('');
  const [title, setTitle] = useState('Untitled');
  const [id, setId] = useState(null);
  const [out, setOut] = useState(null);
  const [running, setRunning] = useState(false);
  const langs = useAsync(() => sandbox.languages(), []);
  const snippets = useAsync(() => sandbox.snippets(), []);
  const ref = useRef({});
  ref.current = { lang, code, stdin };

  useEffect(() => { document.title = 'Playground · CodeMaster'; }, []);
  const run = async () => {
    setRunning(true);
    try { setOut(await sandbox.run(ref.current.lang, ref.current.code, ref.current.stdin)); } catch (e) { toast(errorMessage(e), 'error'); } finally { setRunning(false); }
  };
  const save = async () => {
    try { const s = await sandbox.saveSnippet({ id, title, language: lang, code, stdin }); setId(s.id); snippets.reload(); toast('Snippet saved'); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  const load = (s) => { setId(s.id); setTitle(s.title); setLang(s.language); setCode(s.code); setStdin(s.stdin || ''); setOut(null); };
  const del = async (s) => { await sandbox.deleteSnippet(s.id); if (id === s.id) setId(null); snippets.reload(); };
  const changeLang = (l) => { if (!id && (code === STARTERS[lang] || !code.trim())) setCode(STARTERS[l]); setLang(l); };

  return (
    <AppShell title="Coding Playground" subtitle="A free space to experiment. Ctrl/⌘ + Enter runs your code." wide>
      <div className="cm-split">
        <div className="cm-grow">
          <div className="cm-row">
            <input className="cm-input cm-title-input" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Snippet title" maxLength={120} />
            <select className="cm-select" value={lang} onChange={(e) => changeLang(e.target.value)} aria-label="Language">
              {LANGUAGES.map((l) => <option key={l.key} value={l.key} disabled={langs.data && !langs.data[l.key]}>{l.label}{langs.data && !langs.data[l.key] ? ' (not installed on server)' : ''}</option>)}
            </select>
            <button className="cm-btn" onClick={run} disabled={running}>▶ Run</button>
            <button className="cm-btn cm-btn-ghost" onClick={save}>💾 Save</button>
            <button className="cm-btn cm-btn-ghost" onClick={() => { setId(null); setTitle('Untitled'); setCode(STARTERS[lang]); setOut(null); }}>New</button>
          </div>
          <CodeEditor value={code} onChange={setCode} language={lang} minHeight={300} onRun={run} />
          <details className="cm-stdin"><summary>Standard input (stdin)</summary><textarea className="cm-input cm-mono" rows={3} value={stdin} onChange={(e) => setStdin(e.target.value)} placeholder="Text given to the program's input…" /></details>
          <OutputPanel result={out} running={running} />
        </div>
        <aside className="cm-card cm-history">
          <b>My snippets</b>
          {snippets.data?.length === 0 && <p className="cm-muted">Nothing saved yet.</p>}
          <ul>{(snippets.data || []).map((s) => (
            <li key={s.id} className={s.id === id ? 'on' : ''}><button className="cm-link" onClick={() => load(s)}>{s.title}</button><small>{s.language}</small><button className="cm-x" aria-label={`Delete ${s.title}`} onClick={() => del(s)}>✕</button></li>
          ))}</ul>
        </aside>
      </div>
    </AppShell>
  );
}
