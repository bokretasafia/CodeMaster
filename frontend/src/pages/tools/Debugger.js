import React, { useState } from 'react';
import { LuBug } from 'react-icons/lu';
import { ai } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import AppLayout from '../../components/layout/AppLayout';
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
    <AppLayout title="Error debugging and explanation" subtitle="Paste code. We run it, find the problem and explain it in plain language." back={{ to: '/tools', label: 'All tools' }} width="wide" documentTitle="Debugger">
      <div className="cluster">
        <select className="select lang-select" value={lang} onChange={(e) => { setLang(e.target.value); setCode(SAMPLE[e.target.value]); setRes(null); }} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
        <input className="input grow" placeholder="Optional: what should the program do?" value={intent} onChange={(e) => setIntent(e.target.value)} maxLength={500} aria-label="Expected behaviour" />
        <button className="btn" onClick={analyze} disabled={busy}><LuBug aria-hidden="true" />{busy ? 'Analysing…' : 'Analyse'}</button>
      </div>
      <div className="mt-4"><CodeEditor value={code} onChange={setCode} language={lang} minHeight={240} onRun={analyze} /></div>
      {res && (
        <div className="stack mt-5">
          {res.run && <OutputPanel result={res.run} />}
          <section className={`panel ${res.failed ? 'card-bad' : 'card-ok'}`}>
            <h2 className="cluster">{res.failed ? 'Problem found' : 'Looks good'}{res.ai ? <span className="badge badge-accent">AI</span> : <span className="badge badge-warn">Built-in explanations</span>}</h2>
            <p className="mt-4">{res.summary}</p>
            {res.errors.map((e, i) => (
              <div key={i} className="err mt-4">
                <b>{e.line ? `Line ${e.line}: ` : ''}{e.kind}</b>
                <p><code>{e.message}</code></p>
                {e.explanation && <p>{e.explanation}</p>}{e.fix && <p><b>Fix:</b> {e.fix}</p>}
              </div>
            ))}
            {res.corrected_code && (<><h3 className="mt-5">Suggested fix</h3><Markdown content={'```' + lang + '\n' + res.corrected_code + '\n```'} /><button className="btn btn-secondary" onClick={() => setCode(res.corrected_code)}>Use this code</button></>)}
            {res.tips.length > 0 && <><h3 className="mt-5">How to avoid this</h3><ul className="plain-list">{res.tips.map((t) => <li key={t}>{t}</li>)}</ul></>}
          </section>
          {res.static_issues.length > 0 && <details className="panel"><summary>Style and quality hints ({res.static_issues.length})</summary><ul className="plain-list mt-4">{res.static_issues.map((s, i) => <li key={i}>Line {s.line}: {s.message}</li>)}</ul></details>}
        </div>
      )}
    </AppLayout>
  );
}
