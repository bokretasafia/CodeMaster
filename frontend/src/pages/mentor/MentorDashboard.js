import React from 'react';
import { mentor } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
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
    <AppLayout title="Mentor dashboard" subtitle="Follow your students and moderate community exercises." width="wide" documentTitle="Mentor dashboard">
      <PageState loading={students.loading} error={students.error} onRetry={students.reload} />
      {students.data && (
        <>
          <div className="stats"><div className="stat"><b>{students.data.totals.students}</b><span>students</span></div><div className="stat"><b>{students.data.totals.active_7d}</b><span>active in 7 days</span></div></div>
          <div className="table-wrap mt-5"><table className="table"><thead><tr><th>Student</th><th>Level</th><th>XP</th><th>Streak</th><th>Avg score</th><th>Last active</th><th>Progress</th></tr></thead>
            <tbody>{students.data.students.map((s) => (
              <tr key={s.id}><td><b>{s.username}</b>{s.needs_attention && <span className="badge badge-bad">Needs attention</span>}<br /><span className="faint">{s.email}</span></td><td>{s.level}</td><td>{s.xp}</td><td>{s.streak}</td><td>{s.avg_score ?? 'None'}</td><td>{fmtDate(s.last_active) || 'Never'}</td>
                <td>{s.courses.filter((c) => c.progress > 0).map((c) => `${c.slug} ${c.progress}%`).join(', ') || 'None'}</td></tr>))}</tbody></table></div>
        </>
      )}
      <h2 className="section-h mt-6">Community exercises awaiting review</h2>
      <PageState loading={pending.loading} error={pending.error} onRetry={pending.reload} />
      {pending.data?.length === 0 && <p className="muted">Nothing to review.</p>}
      <div className="stack">{pending.data?.map((e) => (
        <section key={e.id} className="panel"><div className="cluster"><h3>{e.name}</h3><span className="badge">{e.type}</span></div><p className="faint">By {e.author}, {e.chapter}</p>
          <p>{e.description}</p><pre className="cm-output-pre mt-4">{JSON.stringify(e.payload, null, 2)}</pre>
          <div className="cluster mt-4"><button className="btn" onClick={() => review(e.id, true)}>Approve</button><button className="btn btn-secondary" onClick={() => review(e.id, false)}>Reject</button></div></section>
      ))}</div>
    </AppLayout>
  );
}
