import React from 'react';
import { useNavigate } from 'react-router-dom';
import { learning } from '../../api';
import AppShell from '../../components/layout/AppShell';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import { fmtDate } from '../../utils/format';

function Bars({ data, getY, label }) {
  const max = Math.max(1, ...data.map(getY));
  return (
    <svg viewBox={`0 0 ${data.length * 14} 100`} className="cm-chart" role="img" aria-label={label} preserveAspectRatio="none">
      {data.map((d, i) => { const h = (getY(d) / max) * 90; return <rect key={i} x={i * 14 + 2} y={95 - h} width={10} height={h} rx={2}><title>{d.date}: {getY(d)}</title></rect>; })}
    </svg>
  );
}

const Meter = ({ pct }) => <div className="cm-meter"><div style={{ width: `${pct || 0}%` }} /></div>;

export default function ProgressReport() {
  const navigate = useNavigate();
  const { data: r, loading, error, reload } = useAsync(() => learning.report(), []);
  return (
    <AppShell title="Progress Report" subtitle="Your performance across languages, exercise types and time." wide>
      <PageState loading={loading} error={error} onRetry={reload} />
      {r && (
        <>
          <div className="cm-stats-cards">
            {[[r.totals.xp, 'XP'], [r.totals.exercises_completed, 'exercises passed'], [r.totals.avg_score != null ? `${r.totals.avg_score}%` : '—', 'average score'], [r.totals.chapters_completed, 'chapters done'],
              [`🔥 ${r.totals.streak}`, `streak (best ${r.totals.longest_streak})`], [`${r.totals.minutes_spent} min`, 'time on exercises']].map(([v, l]) => <div className="cm-stat" key={l}><b>{v}</b><span>{l}</span></div>)}
          </div>
          <div className="cm-two">
            <section className="cm-card"><h2 className="cm-h2">XP – last 30 days</h2><Bars data={r.timeline} getY={(d) => d.xp} label="XP per day" /></section>
            <section className="cm-card"><h2 className="cm-h2">Attempts – last 30 days</h2><Bars data={r.timeline} getY={(d) => d.submissions} label="Submissions per day" /></section>
          </div>
          <section className="cm-card">
            <h2 className="cm-h2">Courses</h2>
            {r.per_course.map((c) => (
              <details key={c.slug} className="cm-course-detail">
                <summary><b>{c.name}</b> — {c.progress}%{c.skill_level && <span className="cm-badge">{c.skill_level} · ability {c.ability}%</span>}<Meter pct={c.progress} /></summary>
                <table className="cm-table"><thead><tr><th>Chapter</th><th>Progress</th><th>Avg exercise score</th><th>Quiz</th></tr></thead>
                  <tbody>{c.chapters.map((ch) => <tr key={ch.id}><td><a href={`/courses/${c.slug}/${ch.id}`} onClick={(e) => { e.preventDefault(); navigate(`/courses/${c.slug}/${ch.id}`); }}>{ch.title}</a></td><td>{ch.percent}%</td><td>{ch.avg_score ?? '—'}</td><td>{ch.quiz_best ?? '—'}</td></tr>)}</tbody></table>
              </details>
            ))}
          </section>
          <div className="cm-two">
            <section className="cm-card"><h2 className="cm-h2">By exercise type</h2>
              {r.by_type.length === 0 && <p className="cm-muted">Solve some exercises to see your strengths.</p>}
              {r.by_type.map((t) => <div key={t.type} className="cm-type-row"><span>{t.label}</span><Meter pct={t.avg_score} /><span>{t.avg_score}% · {t.attempts} tries</span></div>)}
            </section>
            <section className="cm-card"><h2 className="cm-h2">Efficiency &amp; benchmark</h2>
              <ul className="cm-plain">
                <li>First-try pass rate: <b>{r.efficiency.first_try_pass_rate ?? '—'}{r.efficiency.first_try_pass_rate != null && '%'}</b></li>
                <li>Average attempts to pass: <b>{r.efficiency.avg_attempts_to_pass ?? '—'}</b></li>
                <li>Average seconds per attempt: <b>{r.efficiency.avg_seconds_per_attempt ?? '—'}</b></li>
                <li>Your average vs community: <b>{r.benchmark.your_avg_score ?? '—'}%</b> vs <b>{r.benchmark.community_avg_score ?? '—'}%</b></li>
                <li>XP percentile: <b>top {Math.max(1, 100 - r.benchmark.xp_percentile)}%</b> of {r.benchmark.learners} learners (rank #{r.benchmark.rank})</li>
              </ul>
            </section>
          </div>
          <section className="cm-card"><h2 className="cm-h2">Focus areas</h2>
            {r.weak_areas.length === 0 ? <p className="cm-muted">No weak spots detected — keep going!</p> : (
              <ul className="cm-links">{r.weak_areas.map((w) => <li key={w.chapter_id}>{w.course}: <b>{w.title}</b> — {w.avg_score}% average</li>)}</ul>)}
          </section>
          <section className="cm-card"><h2 className="cm-h2">Badges</h2>
            <div className="cm-badge-grid">{r.badges.map((b) => <div key={b.code} className={`cm-badge-tile ${b.earned_at ? '' : 'locked'}`} title={b.description}><span>{b.icon}</span><b>{b.name}</b><small>{b.earned_at ? fmtDate(b.earned_at) : b.description}</small></div>)}</div>
          </section>
          {r.certificates.length > 0 && <section className="cm-card"><h2 className="cm-h2">Certificates</h2><ul className="cm-links">{r.certificates.map((c) => <li key={c.code}>🎓 <a href={`/certificate/${c.code}`} onClick={(e) => { e.preventDefault(); navigate(`/certificate/${c.code}`); }}>{c.course}</a> — {fmtDate(c.issued_at)}</li>)}</ul></section>}
        </>
      )}
    </AppShell>
  );
}
