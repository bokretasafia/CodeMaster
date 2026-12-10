import React from 'react';
import { mentor } from '../../api';
import { errorMessage } from '../../api/client';
import AppShell from '../../components/layout/AppShell';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { fmtDate } from '../../utils/format';

export default function MentorDashboard() {
  const { toast } = useNotify();
  const students = useAsync(() => mentor.students(), []);
  const pending = useAsync(() => mentor.pending(), []);
  const review = async (id, approve) => {
    try { await mentor.review(id, approve, approve ? '' : 'Needs changes'); toast(approve ? 'Approved' : 'Rejected'); pending.reload(); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  return (
    <AppShell title="Mentor Dashboard" subtitle="Follow your students and moderate community exercises." wide>
      <PageState loading={students.loading} error={students.error} onRetry={students.reload} />
      {students.data && (
        <>
          <div className="cm-stats-cards"><div className="cm-stat"><b>{students.data.totals.students}</b><span>students</span></div><div className="cm-stat"><b>{students.data.totals.active_7d}</b><span>active in 7 days</span></div></div>
          <div className="cm-table-wrap"><table className="cm-table"><thead><tr><th>Student</th><th>Level</th><th>XP</th><th>Streak</th><th>Avg score</th><th>Last active</th><th>Progress</th></tr></thead>
            <tbody>{students.data.students.map((s) => (
              <tr key={s.id} className={s.needs_attention ? 'cm-attn' : ''}><td>{s.username}<br /><small>{s.email}</small>{s.needs_attention && ' ⚠️'}</td><td>{s.level}</td><td>{s.xp}</td><td>{s.streak}</td><td>{s.avg_score ?? '—'}</td><td>{fmtDate(s.last_active) || '—'}</td>
                <td>{s.courses.filter((c) => c.progress > 0).map((c) => `${c.slug} ${c.progress}%`).join(' · ') || '—'}</td></tr>))}</tbody></table></div>
        </>
      )}
      <h2 className="cm-h2">Community exercises awaiting review</h2>
      <PageState loading={pending.loading} error={pending.error} onRetry={pending.reload} />
      {pending.data?.length === 0 && <p className="cm-muted">Nothing to review.</p>}
      {pending.data?.map((e) => (
        <div key={e.id} className="cm-card"><b>{e.name}</b> <span className="cm-badge">{e.type}</span> <span className="cm-muted">by {e.author} · {e.chapter}</span>
          <p>{e.description}</p><pre className="cm-output-pre">{JSON.stringify(e.payload, null, 2)}</pre>
          <div className="cm-actions"><button className="cm-btn" onClick={() => review(e.id, true)}>Approve</button><button className="cm-btn cm-btn-ghost" onClick={() => review(e.id, false)}>Reject</button></div></div>
      ))}
    </AppShell>
  );
}
