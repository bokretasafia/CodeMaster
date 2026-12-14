import React from 'react';
import { Link } from 'react-router-dom';
import { learning } from '../../api';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import { BADGES, CertIcon, FallbackBadgeIcon } from '../../utils/badges';
import useAsync from '../../hooks/useAsync';
import { fmtDate } from '../../utils/format';

function Bars({ data, getY, label }) {
  const max = Math.max(1, ...data.map(getY));
  return (
    <svg viewBox={`0 0 ${data.length * 14} 100`} className="chart" role="img" aria-label={label} preserveAspectRatio="none">
      {data.map((d, i) => { const h = (getY(d) / max) * 90; return <rect key={i} x={i * 14 + 2} y={95 - h} width={10} height={h} rx={2}><title>{d.date}: {getY(d)}</title></rect>; })}
    </svg>
  );
}
const Meter = ({ pct, label }) => <div className="meter" role="progressbar" aria-valuenow={pct || 0} aria-valuemin={0} aria-valuemax={100} aria-label={label}><span style={{ width: `${pct || 0}%` }} /></div>;

export default function ProgressReport() {
  const { data: r, loading, error, reload } = useAsync(() => learning.report(), []);
  const hasActivity = !!r && r.timeline.some((d) => d.xp > 0 || d.submissions > 0);
  return (
    <AppLayout title="Progress report" subtitle="Your performance across languages, exercise types and time." documentTitle="Progress report" width="wide">
      <PageState loading={loading} error={error} onRetry={reload} />
      {r && (
        <div className="stack" style={{ '--gap': '1.5rem' }}>
          <div className="stats">
            {[[r.totals.xp, 'XP'], [r.totals.exercises_completed, 'exercises passed'], [r.totals.avg_score != null ? `${r.totals.avg_score}%` : 'None yet', 'average score'], [r.totals.chapters_completed, 'chapters done'],
              [r.totals.streak, `day streak (best ${r.totals.longest_streak})`], [`${r.totals.minutes_spent} min`, 'time on exercises']].map(([v, l]) => <div className="stat" key={l}><b>{v}</b><span>{l}</span></div>)}
          </div>
          <div className="grid-2" style={{ '--gap': '1.5rem' }}>
            <section className="panel">
              <h2 className="panel-title">XP in the last 30 days</h2>
              {hasActivity ? <Bars data={r.timeline} getY={(d) => d.xp} label="XP per day" />
                : <div className="chart-empty"><p>No XP earned in the last 30 days. Finish an exercise and your trend starts here.</p><Link className="btn btn-secondary btn-sm" to="/courses">Start an exercise</Link></div>}
            </section>
            <section className="panel">
              <h2 className="panel-title">Attempts in the last 30 days</h2>
              {hasActivity ? <Bars data={r.timeline} getY={(d) => d.submissions} label="Submissions per day" />
                : <div className="chart-empty"><p>No attempts logged yet. Every submission you make will show up here.</p><Link className="btn btn-secondary btn-sm" to="/courses">Browse courses</Link></div>}
            </section>
          </div>
          <section className="panel">
            <h2 className="panel-title">Courses</h2>
            {r.per_course.map((c) => (
              <details key={c.slug} className="course-detail">
                <summary><span className="grow"><b>{c.name}</b> {c.skill_level && <span className="badge badge-accent">{c.skill_level}, ability {c.ability}%</span>}</span><span className="pct">{c.progress}%</span></summary>
                <Meter pct={c.progress} label={`${c.name} progress`} />
                <div className="table-wrap mt-4"><table className="table"><thead><tr><th>Chapter</th><th>Progress</th><th>Avg exercise score</th><th>Quiz</th></tr></thead>
                  <tbody>{c.chapters.map((ch) => <tr key={ch.id}><td><Link to={`/courses/${c.slug}/${ch.id}`}>{ch.title}</Link></td><td>{ch.percent}%</td><td>{ch.avg_score ?? 'None'}</td><td>{ch.quiz_best ?? 'None'}</td></tr>)}</tbody></table></div>
              </details>
            ))}
          </section>
          <div className="grid-2" style={{ '--gap': '1.5rem' }}>
            <section className="panel"><h2 className="panel-title">By exercise type</h2>
              {r.by_type.length === 0 && <p className="muted">Solve some exercises to see your strengths.</p>}
              <div className="stack" style={{ '--gap': '0.75rem' }}>{r.by_type.map((t) => <div key={t.type} className="type-row"><span>{t.label}</span><Meter pct={t.avg_score} label={t.label} /><span className="faint">{t.avg_score}% over {t.attempts}</span></div>)}</div>
            </section>
            <section className="panel"><h2 className="panel-title">Efficiency and benchmark</h2>
              <dl className="facts">
                <div><dt>First-try pass rate</dt><dd>{r.efficiency.first_try_pass_rate != null ? `${r.efficiency.first_try_pass_rate}%` : 'None yet'}</dd></div>
                <div><dt>Average attempts to pass</dt><dd>{r.efficiency.avg_attempts_to_pass ?? 'None yet'}</dd></div>
                <div><dt>Seconds per attempt</dt><dd>{r.efficiency.avg_seconds_per_attempt ?? 'None yet'}</dd></div>
                <div><dt>Your average vs community</dt><dd>{r.benchmark.your_avg_score ?? 'None'}% vs {r.benchmark.community_avg_score ?? 'None'}%</dd></div>
                <div><dt>XP rank</dt><dd>Top {Math.max(1, 100 - r.benchmark.xp_percentile)}% of {r.benchmark.learners} learners (#{r.benchmark.rank})</dd></div>
              </dl>
            </section>
          </div>
          <section className="panel"><h2 className="panel-title">Focus areas</h2>
            {r.weak_areas.length === 0 ? <p className="muted">No weak spots detected. Keep going.</p> : <ul className="rows" role="list">{r.weak_areas.map((w) => <li key={w.chapter_id}><Link className="row-link" to={`/courses/${w.course.toLowerCase().replace('c++', 'cpp')}/${w.chapter_id}/revision`}><span className="grow"><b>{w.title}</b><br /><span className="faint">{w.course}</span></span><span className="badge badge-warn">{w.avg_score}% average</span></Link></li>)}</ul>}
          </section>
          <section className="panel"><h2 className="panel-title">Badges</h2>
            <div className="badge-grid">{r.badges.map((b) => { const I = BADGES[b.code]?.icon || FallbackBadgeIcon; return <div key={b.code} className={`badge-tile ${b.earned_at ? '' : 'locked'}`} title={b.description}><I aria-hidden="true" /><b>{b.name}</b><small>{b.earned_at ? fmtDate(b.earned_at) : b.description}</small></div>; })}</div>
          </section>
          {r.certificates.length > 0 && <section className="panel"><h2 className="panel-title">Certificates</h2><ul className="rows" role="list">{r.certificates.map((c) => <li key={c.code}><Link className="row-link" to={`/certificate/${c.code}`}><CertIcon aria-hidden="true" size={18} /><span className="grow"><b>{c.course}</b></span><span className="faint">{fmtDate(c.issued_at)}</span></Link></li>)}</ul></section>}
        </div>
      )}
    </AppLayout>
  );
}
