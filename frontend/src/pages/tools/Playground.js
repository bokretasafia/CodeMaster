import React, { useRef, useState } from 'react';
import { LuPlay, LuPlus, LuSave, LuTrash2 } from 'react-icons/lu';
import { sandbox } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import AppLayout from '../../components/layout/AppLayout';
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

  const run = async () => {
    setRunning(true);
    try { setOut(await sandbox.run(ref.current.lang, ref.current.code, ref.current.stdin)); } catch (e) { toast(errorMessage(e), 'error'); } finally { setRunning(false); }
  };
  const save = async () => {
    try { const s = await sandbox.saveSnippet({ id, title, language: lang, code, stdin }); setId(s.id); snippets.reload(); toast('Snippet saved'); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  const load = (s) => { setId(s.id); setTitle(s.title); setLang(s.language); setCode(s.code); setStdin(s.stdin || ''); setOut(null); };
  const del = async (s) => { await sandbox.deleteSnippet(s.id); if (id === s.id) setId(null); snippets.reload(); };
  const fresh = () => { setId(null); setTitle('Untitled'); setCode(STARTERS[lang]); setOut(null); };
  const changeLang = (l) => { if (!id && (code === STARTERS[lang] || !code.trim())) setCode(STARTERS[l]); setLang(l); };

  return (
    <AppLayout title="Coding playground" subtitle="A free space to experiment. Press Ctrl or ⌘ plus Enter to run." back={{ to: '/tools', label: 'All tools' }} width="wide" documentTitle="Playground">
      <div className="split">
        <div className="grow stack">
          <div className="cluster">
            <input className="input title-input" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Snippet title" maxLength={120} />
            <select className="select lang-select" value={lang} onChange={(e) => changeLang(e.target.value)} aria-label="Language">
              {LANGUAGES.map((l) => <option key={l.key} value={l.key} disabled={langs.data && !langs.data[l.key]}>{l.label}{langs.data && !langs.data[l.key] ? ' (not installed on server)' : ''}</option>)}
            </select>
            <button className="btn" onClick={run} disabled={running}><LuPlay aria-hidden="true" />Run</button>
            <button className="btn btn-secondary" onClick={save}><LuSave aria-hidden="true" />Save</button>
            <button className="btn btn-quiet" onClick={fresh}><LuPlus aria-hidden="true" />New</button>
          </div>
          <CodeEditor value={code} onChange={setCode} language={lang} minHeight={300} onRun={run} />
          <details className="stdin"><summary>Standard input (stdin)</summary><textarea className="textarea mono mt-4" rows={3} value={stdin} onChange={(e) => setStdin(e.target.value)} placeholder="Text given to the program's input" /></details>
          <OutputPanel result={out} running={running} />
        </div>
        <aside className="panel side-list" aria-label="My snippets">
          <h2 className="panel-title">My snippets</h2>
          {snippets.data?.length === 0 && <p className="muted">Nothing saved yet. Write some code and press Save.</p>}
          <ul className="rows" role="list">{(snippets.data || []).map((s) => (
            <li key={s.id} className={s.id === id ? 'is-active' : ''}>
              <button className="btn-link grow" onClick={() => load(s)}><b>{s.title}</b><br /><span className="faint">{s.language}</span></button>
              <button className="icon-btn" aria-label={`Delete ${s.title}`} onClick={() => del(s)}><LuTrash2 /></button>
            </li>))}</ul>
        </aside>
      </div>
    </AppLayout>
  );
}
