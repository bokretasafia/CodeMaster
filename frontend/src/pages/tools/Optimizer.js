import React, { useState } from 'react';
import { ai } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import AppShell from '../../components/layout/AppShell';
import Markdown from '../../components/ui/Markdown';
import { useNotify } from '../../context/NotifyContext';
import { LANGUAGES } from '../../utils/format';

const SAMPLE = 'def unique_words(text):\n    words = text.split()\n    result = []\n    for w in words:\n        if w not in result:\n            result.append(w)\n    out = ""\n    for i in range(len(result)):\n        out += result[i] + " "\n    return out\n';
const CAT = { efficiency: '⚡', readability: '📖', style: '🎨', security: '🔒', correctness: '✅' };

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
    <AppShell title="Code Optimization & Best Practices" subtitle="Get suggestions on efficiency, readability and industry standards." wide>
      <div className="cm-row">
        <select className="cm-select" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
        <button className="cm-btn" onClick={go} disabled={busy}>{busy ? 'Reviewing…' : '⚡ Review my code'}</button>
      </div>
      <CodeEditor value={code} onChange={setCode} language={lang} minHeight={260} onRun={go} />
      {res && (
        <div className="cm-results">
          <div className="cm-card">
            <div className="cm-row"><div className="cm-score-ring" aria-label={`Quality score ${res.score}`}>{res.score}</div>
              <div><h3>Quality score {res.ai ? <span className="cm-badge">AI</span> : <span className="cm-badge cm-badge-warn">static analysis</span>}</h3><p>{res.summary}</p></div></div>
            {res.complexity && <p>⏱ Time <b>{res.complexity.time}</b> · 💾 Space <b>{res.complexity.space}</b>{res.complexity.note && ` — ${res.complexity.note}`}</p>}
          </div>
          {res.issues.length > 0 && <div className="cm-card"><h3>Suggestions</h3><ul className="cm-plain">{res.issues.map((i, k) => <li key={k}>{CAT[i.category] || '•'} <b>{i.category}</b>{i.line ? ` (line ${i.line})` : ''}: {i.message}{i.suggestion && <><br /><i>→ {i.suggestion}</i></>}</li>)}</ul></div>}
          {res.improved_code && <div className="cm-card"><h3>Improved version</h3><Markdown content={'```' + lang + '\n' + res.improved_code + '\n```'} /><button className="cm-btn cm-btn-ghost" onClick={() => setCode(res.improved_code)}>Use this code</button></div>}
          {res.best_practices.length > 0 && <div className="cm-card"><h3>Best practices</h3><ul>{res.best_practices.map((b) => <li key={b}>{b}</li>)}</ul></div>}
        </div>
      )}
    </AppShell>
  );
}
