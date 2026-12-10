import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { learning } from '../../api';
import { errorMessage } from '../../api/client';
import AppShell from '../../components/layout/AppShell';
import { PageState } from '../../components/ui/PageState';
import StarRating from '../../components/ui/StarRating';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { EXERCISE_TYPES } from '../../utils/format';

function Card({ c, onOpen }) {
  return (
    <div className={`cm-card cm-challenge ${c.completed ? 'cm-challenge-done' : ''}`}>
      <div className="cm-challenge-top"><b>{c.name}</b><StarRating value={c.difficulty} /></div>
      <p className="cm-muted">{c.course} · {EXERCISE_TYPES[c.type]}</p>
      {c.reason && <p>🎯 {c.reason}</p>}
      <div className="cm-row"><span className="cm-badge">+{c.bonus_xp} bonus XP</span>{c.best_score != null && <span className="cm-badge">best {c.best_score}%</span>}</div>
      <button className="cm-btn" onClick={() => onOpen(c)}>{c.completed ? '✔ Done — practise again' : 'Start'}</button>
    </div>
  );
}

export default function Challenges() {
  const navigate = useNavigate();
  const { toast } = useNotify();
  const { data, loading, error, reload } = useAsync(() => learning.challenges(), []);
  const [busy, setBusy] = useState(false);
  const open = (c) => navigate(`/challenge/${c.chapter_id}/${c.exercise_id}`);
  const more = async () => {
    setBusy(true);
    try { await learning.newChallenge(); await reload(); toast('New challenge ready'); } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  return (
    <AppShell title="Personalised Challenges" subtitle="Generated from your weak spots, your goal and your current level."
      actions={<button className="cm-btn" onClick={more} disabled={busy}>{busy ? 'Generating…' : '＋ Another challenge'}</button>}>
      <PageState loading={loading} error={error} onRetry={reload} label="Building your challenges…" />
      {data && (
        <>
          <h2 className="cm-h2">Today</h2>
          <div className="cm-grid">{data.daily.map((c) => <Card key={c.id} c={c} onOpen={open} />)}{data.daily.length === 0 && <p>Start a course to unlock daily challenges.</p>}</div>
          <h2 className="cm-h2">This week</h2>
          <div className="cm-grid">{data.weekly.map((c) => <Card key={c.id} c={c} onOpen={open} />)}</div>
          <p className="cm-muted">Challenges completed so far: <b>{data.completed_total}</b></p>
        </>
      )}
    </AppShell>
  );
}
