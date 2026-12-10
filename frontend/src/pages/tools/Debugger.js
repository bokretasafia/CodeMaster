import React, { useState } from 'react';
import { ai } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import AppShell from '../../components/layout/AppShell';
import Markdown from '../../components/ui/Markdown';
import { useNotify } from '../../context/NotifyContext';
import { LANGUAGES } from '../../utils/format';

const SAMPLE = { python: 'numbers = [1, 2, 3]\nprint(numbers[3])\nprint(totl)\n', javascript: 'const items = [1, 2, 3];\nconsole.log(items.lenght.toFixed());\n', java: 'public class Main {\n    public static void main(String[] args) {\n        int x = "hello";\n        System.out.println(x);\n    }\n}\n', cpp: '#include <iostream>\nint main() {\n    std::cout << "Hi" << std::endl\n    return 0;\n}\n', kotlin: 'fun main() {\n    val x: Int = "text"\n    println(x)\n}\n', php: '<?php\necho $undefinedVar + 1\n' };

export default function Debugger() {
  const { toast } = useNotify();
  const [lang, setLang] = useState('python');
  const [code, setCode] = useState(SAMPLE.python);
  const [intent, setIntent] = useState('');
  const [res, setRes] = useState(null);
  const [busy, setBusy] = useState(false);
  const analyze = async () => {
    setBusy(true); setRes(null);
    try { setRes(await ai.debug({ language: lang, code, expected_behavior: intent })); } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  return (
    <AppShell title="Error Debugging & Explanation" subtitle="Paste code. We run it, find the problem and explain it in plain language." wide>
      <div className="cm-row">
        <select className="cm-select" value={lang} onChange={(e) => { setLang(e.target.value); setCode(SAMPLE[e.target.value]); setRes(null); }} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
        <input className="cm-input cm-grow" placeholder="(optional) What should the program do?" value={intent} onChange={(e) => setIntent(e.target.value)} maxLength={500} aria-label="Expected behaviour" />
        <button className="cm-btn" onClick={analyze} disabled={busy}>{busy ? 'Analysing…' : '🐞 Analyse'}</button>
      </div>
      <CodeEditor value={code} onChange={setCode} language={lang} minHeight={240} onRun={analyze} />
      {res && (
        <div className="cm-results">
          {res.run && <OutputPanel result={res.run} />}
          <div className={`cm-card ${res.failed ? 'cm-card-bad' : 'cm-card-ok'}`}>
            <h3>{res.failed ? '❌ Problem found' : '✅ Looks good'}{res.ai ? <span className="cm-badge">AI</span> : <span className="cm-badge cm-badge-warn">built-in explanations</span>}</h3>
            <p>{res.summary}</p>
            {res.errors.map((e, i) => (
              <div key={i} className="cm-err">
                <b>{e.line ? `Line ${e.line} — ` : ''}{e.kind}</b><p><code>{e.message}</code></p>
                {e.explanation && <p>{e.explanation}</p>}{e.fix && <p>🔧 <b>Fix:</b> {e.fix}</p>}
              </div>
            ))}
            {res.corrected_code && (<><h4>Suggested fix</h4><Markdown content={'```' + lang + '\n' + res.corrected_code + '\n```'} /><button className="cm-btn cm-btn-ghost" onClick={() => setCode(res.corrected_code)}>Use this code</button></>)}
            {res.tips.length > 0 && <><h4>How to avoid this</h4><ul>{res.tips.map((t) => <li key={t}>{t}</li>)}</ul></>}
          </div>
          {res.static_issues.length > 0 && <details className="cm-card"><summary>Style &amp; quality hints ({res.static_issues.length})</summary><ul>{res.static_issues.map((s, i) => <li key={i}>Line {s.line}: {s.message}</li>)}</ul></details>}
        </div>
      )}
    </AppShell>
  );
}
