import React, { useState } from 'react';
import { LuGauge } from 'react-icons/lu';
import { ai } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import AppLayout from '../../components/layout/AppLayout';
import Markdown from '../../components/ui/Markdown';
import ProgressRing from '../../components/ui/ProgressRing';
import { useNotify } from '../../context/NotifyContext';
import { LANGUAGES } from '../../utils/format';

const SAMPLE = 'def unique_words(text):\n    words = text.split()\n    result = []\n    for w in words:\n        if w not in result:\n            result.append(w)\n    out = ""\n    for i in range(len(result)):\n        out += result[i] + " "\n    return out\n';
const CAT = { efficiency: 'Efficiency', readability: 'Readability', style: 'Style', security: 'Security', correctness: 'Correctness' };

export default function Optimizer() {
  const { toast } = useNotify();
  const [lang, setLang] = useState('python');
  const [code, setCode] = useState(SAMPLE);
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true); setRes(null);
    try { setRes(await ai.optimize({ language: lang, code })); } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  return (
    <AppLayout title="Code optimization and best practices" subtitle="Suggestions on efficiency, readability and industry standards." back={{ to: '/tools', label: 'All tools' }} width="wide" documentTitle="Optimizer">
      <div className="cluster">
        <select className="select lang-select" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
        <button className="btn" onClick={go} disabled={busy}><LuGauge aria-hidden="true" />{busy ? 'Reviewing…' : 'Review my code'}</button>
      </div>
      <div className="mt-4"><CodeEditor value={code} onChange={setCode} language={lang} minHeight={260} onRun={go} /></div>
      {!res && !busy && (
        <div className="optimizer-intro">
          <div><b>What you get back</b><p className="muted">A scored review of the code above, with the reasoning behind every suggestion.</p></div>
          <ul className="optimizer-checks" role="list">{Object.values(CAT).map((c) => <li key={c} className="badge">{c}</li>)}</ul>
        </div>
      )}
      {res && (
        <div className="stack mt-5">
          <section className="panel cluster" style={{ '--gap': '1.25rem', flexWrap: 'nowrap' }}>
            <ProgressRing value={res.score} size="5rem" label={`Quality score ${res.score}`} />
            <div className="grow">
              <h2 className="cluster">Quality score {res.ai ? <span className="badge badge-accent">AI</span> : <span className="badge badge-warn">Static analysis</span>}</h2>
              <p>{res.summary}</p>
              {res.complexity && <p className="muted mt-4">Time <b>{res.complexity.time}</b>, space <b>{res.complexity.space}</b>{res.complexity.note && `. ${res.complexity.note}`}</p>}
            </div>
          </section>
          {res.issues.length > 0 && <section className="panel"><h2 className="panel-title">Suggestions</h2><ul className="rows" role="list">{res.issues.map((i, k) => <li key={k} style={{ alignItems: 'flex-start' }}><span className="badge">{CAT[i.category] || i.category}</span><span className="grow">{i.line ? `Line ${i.line}: ` : ''}{i.message}{i.suggestion && <><br /><span className="muted">{i.suggestion}</span></>}</span></li>)}</ul></section>}
          {res.improved_code && <section className="panel"><h2 className="panel-title">Improved version</h2><Markdown content={'```' + lang + '\n' + res.improved_code + '\n```'} /><button className="btn btn-secondary" onClick={() => setCode(res.improved_code)}>Use this code</button></section>}
          {res.best_practices.length > 0 && <section className="panel"><h2 className="panel-title">Best practices</h2><ul className="plain-list">{res.best_practices.map((b) => <li key={b}>{b}</li>)}</ul></section>}
        </div>
      )}
    </AppLayout>
  );
}
