import React, { useState } from 'react';
import { LuCircleCheck, LuPlus } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { learning } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import StarRating from '../../components/ui/StarRating';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { EXERCISE_TYPES } from '../../utils/format';

function Card({ c }) {
  return (
    <article className={`panel challenge ${c.completed ? 'is-done' : ''}`}>
      <div className="cluster cluster-between"><h3>{c.name}</h3><StarRating value={c.difficulty} /></div>
      <p className="faint">{c.course}, {EXERCISE_TYPES[c.type]}</p>
      {c.reason && <p className="muted">{c.reason}</p>}
      <div className="cluster"><span className="badge badge-warn">+{c.bonus_xp} bonus XP</span>{c.best_score != null && <span className="badge">Best {c.best_score}%</span>}{c.completed && <span className="badge badge-ok"><LuCircleCheck aria-hidden="true" />Done</span>}</div>
      <Link className={`btn ${c.completed ? 'btn-secondary' : ''}`} to={`/challenge/${c.chapter_id}/${c.exercise_id}`}>{c.completed ? 'Practise again' : 'Start'}</Link>
    </article>
  );
}

export default function Challenges() {
  const { toast } = useNotify();
  const { data, loading, error, reload } = useAsync(() => learning.challenges(), []);
  const [busy, setBusy] = useState(false);
  const more = async () => {
    setBusy(true);
    try { await learning.newChallenge(); await reload(); toast('New challenge ready'); } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  return (
    <AppLayout title="Personalised challenges" subtitle="Built from your weak spots, your goal and your current level." documentTitle="Challenges"
      actions={<button className="btn" onClick={more} disabled={busy}><LuPlus aria-hidden="true" />{busy ? 'Generating…' : 'Another challenge'}</button>}>
      <PageState loading={loading} error={error} onRetry={reload} label="Building your challenges…" />
      {data && (
        <>
          <h2 className="section-h">Today</h2>
          <div className="grid-auto" style={{ '--min': '19rem' }}>{data.daily.map((c) => <Card key={c.id} c={c} />)}</div>
          {data.daily.length === 0 && <p className="muted">Start a course to unlock daily challenges.</p>}
          <h2 className="section-h mt-6">This week</h2>
          <div className="grid-auto" style={{ '--min': '19rem' }}>{data.weekly.map((c) => <Card key={c.id} c={c} />)}</div>
          <p className="muted mt-5">Challenges completed so far: <b>{data.completed_total}</b></p>
        </>
      )}
    </AppLayout>
  );
}
