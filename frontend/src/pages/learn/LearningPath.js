import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { learning } from '../../api';
import AppShell from '../../components/layout/AppShell';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';

const ICON = { chapters: '📘', tool: '🛠️', article: '📄' };

export default function LearningPath() {
  const navigate = useNavigate();
  const [goal, setGoal] = useState(null);
  const { data, loading, error, reload } = useAsync(() => learning.path(goal), [goal]);
  const choose = async (g) => { await learning.setGoal(g); setGoal(g); };
  return (
    <AppShell title="Learning Path" subtitle="A roadmap built from your goal and your progress.">
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && (
        <>
          <div className="cm-row">
            <label htmlFor="goal"><b>My goal:</b></label>
            <select id="goal" className="cm-select" value={data.goal} onChange={(e) => choose(e.target.value)}>
              {data.goals.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}
            </select>
            <div className="cm-meter cm-meter-lg" role="progressbar" aria-valuenow={data.progress}><div style={{ width: `${data.progress}%` }} /></div>
            <b>{data.progress}%</b>
          </div>
          {data.hint && <div className="cm-note">💡 {data.hint}</div>}
          <ol className="cm-path">
            {data.steps.map((s) => (
              <li key={s.index} className={`cm-step cm-step-${s.status}`}>
                <div className="cm-step-dot" aria-hidden>{s.status === 'done' ? '✔' : s.index + 1}</div>
                <div className="cm-step-body">
                  <h3>{ICON[s.kind]} {s.kind === 'chapters' ? `${s.title}` : s.title}</h3>
                  <p>{s.description}{s.kind === 'chapters' && ` (${s.course_name}, chapters ${s.from}–${s.to})`}</p>
                  {s.kind === 'chapters' && <div className="cm-meter"><div style={{ width: `${s.progress}%` }} /></div>}
                </div>
                <button className={`cm-btn ${s.status === 'current' ? '' : 'cm-btn-ghost'}`} onClick={() => navigate(s.link)}>{s.status === 'done' ? 'Review' : s.status === 'current' ? 'Continue' : 'Open'}</button>
              </li>
            ))}
          </ol>
        </>
      )}
    </AppShell>
  );
}
