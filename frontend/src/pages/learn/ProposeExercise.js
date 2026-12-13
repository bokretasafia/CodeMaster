import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { exercises } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';

const TYPES = [['mcq', 'Multiple choice'], ['true_false', 'True or False'], ['predict_output', 'Predict the output']];

/** Community-contributed exercises (reviewed by a mentor before they appear). */
export default function ProposeExercise() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useNotify();
  const chapter = Number(params.get('chapter'));
  const [f, setF] = useState({ type: 'mcq', name: '', difficulty: 2, description: '', question: '', options: ['', '', '', ''], correct: 0, statement: '', answer: true, code: '', expected: '' });
  const [busy, setBusy] = useState(false);
  const mine = useAsync(() => exercises.mine(), []);
  const set = (k, v) => setF({ ...f, [k]: v });

  const submit = async (e) => {
    e.preventDefault();
    const payload = f.type === 'mcq' ? { question: f.question, options: f.options.filter(Boolean), correct_index: Math.min(f.correct, f.options.filter(Boolean).length - 1) }
      : f.type === 'true_false' ? { statement: f.statement, answer: f.answer } : { code: f.code, expected_output: f.expected };
    setBusy(true);
    try { const r = await exercises.propose({ chapter_id: chapter, type: f.type, name: f.name, difficulty: Number(f.difficulty), description: f.description || f.name, payload }); toast(r.message, 'xp', 6000); mine.reload(); navigate(-1); }
    catch (ex) { toast(errorMessage(ex), 'error', 6000); } finally { setBusy(false); }
  };

  return (
    <AppLayout title="Propose an exercise" subtitle="Share an exercise with the community. A mentor reviews it, and approved exercises earn you 25 XP." back={{ to: '/dashboard' }} width="narrow" documentTitle="Propose an exercise">
      {!chapter && <p className="error-text">Open this page from a chapter's exercise list.</p>}
      <form className="panel stack" onSubmit={submit}>
        <div className="field"><label htmlFor="t">Type</label><select id="t" className="select" value={f.type} onChange={(e) => set('type', e.target.value)}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <div className="field"><label htmlFor="n">Title</label><input id="n" className="input" required maxLength={140} value={f.name} onChange={(e) => set('name', e.target.value)} /></div>
        <div className="field"><label htmlFor="d">Difficulty (1 to 5)</label><input id="d" className="input" type="number" min={1} max={5} value={f.difficulty} onChange={(e) => set('difficulty', e.target.value)} /></div>
        <div className="field"><label htmlFor="i">Instructions</label><textarea id="i" className="textarea" rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} /></div>
        {f.type === 'mcq' && (<>
          <div className="field"><label htmlFor="q">Question</label><input id="q" className="input" required value={f.question} onChange={(e) => set('question', e.target.value)} /></div>
          {f.options.map((o, i) => (
            <div key={i} className="cluster" style={{ flexWrap: 'nowrap' }}>
              <input className="input grow" aria-label={`Option ${i + 1}`} placeholder={`Option ${i + 1}`} value={o} onChange={(e) => set('options', f.options.map((x, j) => (j === i ? e.target.value : x)))} />
              <label className="check nowrap"><input type="radio" name="correct" checked={f.correct === i} onChange={() => set('correct', i)} />Correct</label>
            </div>
          ))}
        </>)}
        {f.type === 'true_false' && (<>
          <div className="field"><label htmlFor="s">Statement</label><input id="s" className="input" required value={f.statement} onChange={(e) => set('statement', e.target.value)} /></div>
          <div className="field"><label htmlFor="a">Answer</label><select id="a" className="select" value={String(f.answer)} onChange={(e) => set('answer', e.target.value === 'true')}><option value="true">True</option><option value="false">False</option></select></div>
        </>)}
        {f.type === 'predict_output' && (<>
          <div className="field"><label htmlFor="c">Code</label><textarea id="c" className="textarea mono" rows={6} required value={f.code} onChange={(e) => set('code', e.target.value)} /></div>
          <div className="field"><label htmlFor="x">Expected output</label><textarea id="x" className="textarea mono" rows={2} required value={f.expected} onChange={(e) => set('expected', e.target.value)} /></div>
        </>)}
        <div><button className="btn" disabled={busy || !chapter}>{busy ? 'Sending…' : 'Submit for review'}</button></div>
      </form>
      {mine.data?.length > 0 && (<><h2 className="section-h mt-6">My submissions</h2>
        <ul className="rows panel" role="list" style={{ padding: '0 1rem' }}>{mine.data.map((m) => <li key={m.id}><span className="grow">{m.name}</span><span className={`badge ${m.status === 'approved' ? 'badge-ok' : m.status === 'rejected' ? 'badge-bad' : 'badge-warn'}`}>{m.status}</span>{m.review_note && <span className="faint">{m.review_note}</span>}</li>)}</ul></>)}
    </AppLayout>
  );
}
