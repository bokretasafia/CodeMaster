import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LuClock, LuPlay } from 'react-icons/lu';
import { interview } from '../../api';
import { errorMessage } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import AppLayout from '../../components/layout/AppLayout';
import Markdown from '../../components/ui/Markdown';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { LANGUAGES, fmtDate, mmss } from '../../utils/format';

function Setup({ onStart }) {
  const { toast } = useNotify();
  const [f, setF] = useState({ language: 'python', count: 2, minutes: 30, difficulty: '' });
  const [busy, setBusy] = useState(false);
  const past = useAsync(() => interview.sessions(), []);
  const start = async () => {
    setBusy(true);
    try { onStart(await interview.start({ ...f, count: Number(f.count), minutes: Number(f.minutes), difficulty: f.difficulty || undefined })); } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  const active = (past.data || []).find((s) => s.status === 'active');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <AppLayout title="Interview prep and coding tests" subtitle="Timed problems with hidden test cases, like a real technical screen." back={{ to: '/tools', label: 'All tools' }} documentTitle="Interview prep">
      <section className="panel">
        <div className="grid-2" style={{ '--gap': '1rem' }}>
          <div className="field"><label htmlFor="il">Language</label><select id="il" className="select" value={f.language} onChange={set('language')}>{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select></div>
          <div className="field"><label htmlFor="ic">Problems</label><select id="ic" className="select" value={f.count} onChange={set('count')}>{[1, 2, 3, 4, 5].map((n) => <option key={n}>{n}</option>)}</select></div>
          <div className="field"><label htmlFor="im">Time limit</label><select id="im" className="select" value={f.minutes} onChange={set('minutes')}><option value={0}>Untimed practice</option>{[15, 30, 45, 60, 90].map((m) => <option key={m} value={m}>{m} minutes</option>)}</select></div>
          <div className="field"><label htmlFor="id">Difficulty</label><select id="id" className="select" value={f.difficulty} onChange={set('difficulty')}><option value="">Mixed</option><option value="easy">Easy</option><option value="medium">Medium</option></select></div>
        </div>
        <div className="cluster mt-5">
          <button className="btn btn-lg" onClick={start} disabled={busy}><LuPlay aria-hidden="true" />{busy ? 'Starting…' : 'Start test'}</button>
          {active && <button className="btn btn-secondary" onClick={async () => onStart(await interview.session(active.id))}>Resume active test</button>}
        </div>
      </section>
      <h2 className="section-h mt-6">History</h2>
      <div className="table-wrap"><table className="table"><thead><tr><th>Date</th><th>Language</th><th>Problems</th><th>Limit</th><th>Score</th></tr></thead>
        <tbody>{(past.data || []).map((s) => <tr key={s.id}><td>{fmtDate(s.started_at)}</td><td>{s.language}</td><td>{s.problems}</td><td>{s.minutes ? `${s.minutes} min` : 'untimed'}</td><td>{s.status === 'finished' ? `${s.score}%` : 'in progress'}</td></tr>)}
          {past.data?.length === 0 && <tr><td colSpan={5}>No tests yet.</td></tr>}</tbody></table></div>
    </AppLayout>
  );
}

function Session({ initial, onExit }) {
  const { toast, reward } = useNotify();
  const [s, setS] = useState(initial);
  const [idx, setIdx] = useState(0);
  const [codes, setCodes] = useState(() => Object.fromEntries(initial.problems.map((p) => [p.id, p.starter_code])));
  const [left, setLeft] = useState(initial.seconds_left);
  const [res, setRes] = useState({});
  const [busy, setBusy] = useState(false);
  const finished = s.status === 'finished';
  const codeRef = useRef(codes);
  codeRef.current = codes;
  const p = s.problems[idx];

  const finish = useCallback(async () => {
    try { const r = await interview.finish(s.id); setS(r); reward({ xp_gained: r.report?.xp }); } catch (e) { toast(errorMessage(e), 'error'); }
  }, [s.id, toast, reward]);

  useEffect(() => {
    if (finished || left === null) return undefined;
    const t = setInterval(() => setLeft((v) => (v > 0 ? v - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [finished, left === null]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (left === 0 && !finished) { toast('Time is up. Finishing your test.', 'error'); finish(); } }, [left, finished, finish, toast]);

  const submit = async () => {
    setBusy(true);
    try {
      const r = await interview.submit(s.id, { problem_id: p.id, code: codeRef.current[p.id], language: s.language });
      setRes({ ...res, [p.id]: r });
      setS({ ...s, problems: s.problems.map((q) => (q.id === p.id ? { ...q, best: q.best && q.best.passed / q.best.total >= r.passed / r.total ? q.best : { passed: r.passed, total: r.total } } : q)) });
    } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };

  if (finished) {
    return (
      <AppLayout title="Test finished" subtitle={`Score: ${s.score}%`} documentTitle="Test finished" actions={<button className="btn" onClick={onExit}>New test</button>}>
        <div className="grid-auto" style={{ '--min': '20rem' }}>{s.report.problems.map((r) => (
          <section key={r.problem} className="panel"><h2 className="panel-title">{r.problem}</h2><p>{r.attempted ? `${r.passed} of ${r.total} tests passed` : 'Not attempted'}</p>
            {r.feedback && <><p className="muted mt-4">Time {r.feedback.time_complexity}, space {r.feedback.space_complexity}</p><p>{r.feedback.feedback}</p>{r.feedback.improvement && <p className="muted">To improve: {r.feedback.improvement}</p>}</>}</section>))}</div>
        <p className="muted mt-5">XP earned: {s.report.xp}{s.score >= 70 ? ', plus a 25 XP bonus for scoring 70% or more' : ''}</p>
      </AppLayout>
    );
  }
  const r = res[p.id];
  return (
    <AppLayout
      title="Coding test" width="wide" documentTitle="Coding test"
      actions={<>{left !== null && <span className={`timer ${left < 120 ? 'timer-low' : ''}`} role="timer"><LuClock aria-hidden="true" />{mmss(left)}</span>}<button className="btn btn-secondary" onClick={() => window.confirm('Finish the test now?') && finish()}>Finish test</button></>}
    >
      <div className="tabs" role="tablist">{s.problems.map((q, i) => <button key={q.id} className="tab" role="tab" aria-selected={i === idx} onClick={() => setIdx(i)}>{i + 1}. {q.title}{q.best && ` (${q.best.passed}/${q.best.total})`}</button>)}</div>
      <div className="split split-problem">
        <section className="panel problem" aria-label="Problem"><div className="cluster"><h2>{p.title}</h2><span className={`badge diff-${p.difficulty}`}>{p.difficulty}</span></div><Markdown content={p.description} />
          {p.examples.map((e, i) => <div key={i} className="example mt-4"><div>Input: <code>{e.input.replace(/\n/g, '\\n')}</code></div><div>Output: <code>{e.expected.replace(/\n/g, '\\n')}</code></div></div>)}</section>
        <div className="grow stack">
          <CodeEditor value={codes[p.id]} onChange={(v) => setCodes({ ...codes, [p.id]: v })} language={s.language} minHeight={320} />
          <div><button className="btn btn-lg" onClick={submit} disabled={busy}>{busy ? 'Running tests…' : 'Submit and run tests'}</button></div>
          {r && (r.compile_error ? <pre className="cm-output-pre cm-output-err">{r.compile_error}</pre> : (
            <section className="panel"><h3>{r.passed} of {r.total} tests passed</h3>
              <div className="test-list mt-4">{r.results.map((t, i) => <div key={i} className={`test ${t.passed ? 'test-ok' : 'test-bad'}`}><span>{t.passed ? 'Passed' : 'Failed'}: {t.hidden ? 'hidden test' : `test ${i + 1}`}{t.timed_out && ', time limit exceeded'}</span>{!t.passed && !t.hidden && <div className="test-detail">Expected <code>{t.expected.replace(/\n/g, '\\n')}</code>, got <code>{(t.actual || '(nothing)').replace(/\n/g, '\\n')}</code></div>}</div>)}</div></section>))}
        </div>
      </div>
    </AppLayout>
  );
}

export default function Interview() {
  const [session, setSession] = useState(null);
  if (session) return <Session key={session.id} initial={session} onExit={() => setSession(null)} />;
  return <Setup onStart={setSession} />;
}
