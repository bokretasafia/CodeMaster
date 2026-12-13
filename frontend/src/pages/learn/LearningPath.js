import React, { useState } from 'react';
import { LuBookOpen, LuCheck, LuFileText, LuWrench } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { learning } from '../../api';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';

const KIND = { chapters: LuBookOpen, tool: LuWrench, article: LuFileText };

export default function LearningPath() {
  const [goal, setGoal] = useState(null);
  const { data, loading, error, reload } = useAsync(() => learning.path(goal), [goal]);
  const choose = async (g) => { await learning.setGoal(g); setGoal(g); };
  return (
    <AppLayout title="Learning path" subtitle="A roadmap built from your goal and your progress." documentTitle="Learning path">
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && (
        <>
          <div className="panel cluster" style={{ '--gap': '1rem' }}>
            <label htmlFor="goal"><b>My goal</b></label>
            <select id="goal" className="select goal-select" value={data.goal} onChange={(e) => choose(e.target.value)}>{data.goals.map((g) => <option key={g.key} value={g.key}>{g.label}</option>)}</select>
            <div className="meter grow" role="progressbar" aria-valuenow={data.progress} aria-valuemin={0} aria-valuemax={100} aria-label="Path progress"><span style={{ width: `${data.progress}%` }} /></div>
            <b>{data.progress}%</b>
          </div>
          {data.hint && <div className="callout mt-4">{data.hint}</div>}
          <ol className="trail mt-5" role="list">
            {data.steps.map((s) => {
              const Icon = KIND[s.kind] || LuBookOpen;
              return (
                <li key={s.index} className={`trail-item is-${s.status === 'done' ? 'done' : s.status === 'current' ? 'current' : 'todo'}`}>
                  <span className="trail-node" aria-hidden="true">{s.status === 'done' ? <LuCheck /> : s.index + 1}</span>
                  <div className="trail-card static">
                    <Icon className="trail-kind" aria-hidden="true" />
                    <div className="grow">
                      <h3>{s.title}{s.status === 'current' && <span className="badge badge-accent">Up next</span>}</h3>
                      <p className="muted">{s.description}{s.kind === 'chapters' && ` ${s.course_name}, chapters ${s.from} to ${s.to}.`}</p>
                      {s.kind === 'chapters' && <div className="meter mt-4" aria-hidden="true"><span style={{ width: `${s.progress}%` }} /></div>}
                    </div>
                    <Link className={`btn btn-sm ${s.status === 'current' ? '' : 'btn-secondary'}`} to={s.link}>{s.status === 'done' ? 'Review' : s.status === 'current' ? 'Continue' : 'Open'}</Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </AppLayout>
  );
}
