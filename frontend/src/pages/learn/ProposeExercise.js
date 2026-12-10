import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { exercises } from '../../api';
import { errorMessage } from '../../api/client';
import AppShell from '../../components/layout/AppShell';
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
    <AppShell title="Propose an exercise" subtitle="Share an exercise with the community. A mentor reviews it; approved exercises earn you 25 XP.">
      {!chapter && <p className="cm-error-text">Open this page from a chapter's exercise list.</p>}
      <form className="cm-form" onSubmit={submit}>
        <label>Type<select className="cm-select" value={f.type} onChange={(e) => set('type', e.target.value)}>{TYPES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Title<input className="cm-input" required maxLength={140} value={f.name} onChange={(e) => set('name', e.target.value)} /></label>
        <label>Difficulty (1–5)<input className="cm-input" type="number" min={1} max={5} value={f.difficulty} onChange={(e) => set('difficulty', e.target.value)} /></label>
        <label>Instructions<textarea className="cm-input" rows={3} value={f.description} onChange={(e) => set('description', e.target.value)} /></label>
        {f.type === 'mcq' && (<>
          <label>Question<input className="cm-input" required value={f.question} onChange={(e) => set('question', e.target.value)} /></label>
          {f.options.map((o, i) => (
            <label key={i} className="cm-row">Option {i + 1}<input className="cm-input" value={o} onChange={(e) => set('options', f.options.map((x, j) => (j === i ? e.target.value : x)))} />
              <input type="radio" name="correct" aria-label={`Option ${i + 1} is correct`} checked={f.correct === i} onChange={() => set('correct', i)} /> correct</label>
          ))}
        </>)}
        {f.type === 'true_false' && (<>
          <label>Statement<input className="cm-input" required value={f.statement} onChange={(e) => set('statement', e.target.value)} /></label>
          <label>Answer<select className="cm-select" value={String(f.answer)} onChange={(e) => set('answer', e.target.value === 'true')}><option value="true">True</option><option value="false">False</option></select></label>
        </>)}
        {f.type === 'predict_output' && (<>
          <label>Code<textarea className="cm-input cm-mono" rows={6} required value={f.code} onChange={(e) => set('code', e.target.value)} /></label>
          <label>Expected output<textarea className="cm-input cm-mono" rows={2} required value={f.expected} onChange={(e) => set('expected', e.target.value)} /></label>
        </>)}
        <button className="cm-btn" disabled={busy || !chapter}>{busy ? 'Sending…' : 'Submit for review'}</button>
      </form>
      {mine.data?.length > 0 && (<><h2 className="cm-h2">My submissions</h2>
        <ul className="cm-links">{mine.data.map((m) => <li key={m.id}>{m.name} — <b>{m.status}</b>{m.review_note && ` (${m.review_note})`}</li>)}</ul></>)}
    </AppShell>
  );
}
