import React, { useState } from 'react';
import { LuArrowRight, LuFlame, LuTrophy, LuZap } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { learning } from '../../api';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import ProgressRing from '../../components/ui/ProgressRing';
import { useAuth } from '../../context/AuthContext';
import useAsync from '../../hooks/useAsync';
import { LANG_ICONS } from '../../utils/format';

export default function Dashboard() {
  const { user } = useAuth();
  const { data, loading, error, reload } = useAsync(() => learning.dashboard(), []);
  const [sel, setSel] = useState(0);
  const u = data?.user;
  const course = data?.courses[sel];
  const goal = u ? Math.min(100, Math.round((100 * u.xp_today) / Math.max(1, u.daily_goal))) : 0;
  const [first, ...rest] = data?.recommendations || [];

  return (
    <AppLayout title={`Welcome back, ${(user?.username || '').split(' ')[0]}`} subtitle={u ? (goal >= 100 ? 'Daily goal reached. Anything more is a bonus.' : `${Math.max(0, u.daily_goal - u.xp_today)} XP to reach today's goal.`) : undefined} documentTitle="Dashboard" width="wide">
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && (
        <div className="dash">
          <section className="dash-main stack" style={{ '--gap': '1.5rem' }}>
            {first && (
              <div className="panel resume">
                <div className="grow"><h2>{first.title}</h2><p className="muted">{first.subtitle}</p></div>
                <Link className="btn btn-lg" to={first.link}>{first.kind === 'continue' ? 'Continue' : 'Open'}<LuArrowRight aria-hidden="true" /></Link>
              </div>
            )}
            <div>
              <h2 className="section-h">Your courses</h2>
              <ul className="rows panel" role="list" style={{ padding: '0 1.25rem' }}>
                {data.courses.map((c, i) => (
                  <li key={c.slug}>
                    <Link className="course-row" to={`/courses/${c.slug}`} onMouseEnter={() => setSel(i)}>
                      {LANG_ICONS[c.slug] ? <img src={LANG_ICONS[c.slug]} alt="" width="28" height="28" /> : <span className="course-glyph-letter mini" aria-hidden="true">{c.name[0]}</span>}
                      <b className="course-row-name">{c.name}</b>
                      {c.skill_level && <span className="badge hide-sm">{c.skill_level}</span>}
                      <div className="meter grow" role="progressbar" aria-valuenow={c.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${c.name} progress`}><span style={{ width: `${c.progress}%` }} /></div>
                      <span className="pct">{c.progress}%</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="section-h">Chapter map</h2>
              <div className="tabs" role="tablist" aria-label="Choose a course">
                {data.courses.map((c, i) => <button key={c.slug} className="tab" role="tab" aria-selected={i === sel} onClick={() => setSel(i)}>{c.name}</button>)}
              </div>
              {course && (
                <ol className="chapter-tiles" role="list">
                  {course.chapters.map((ch) => (
                    <li key={ch.id}>
                      <Link className={`chapter-tile ${ch.percent >= 100 ? 'is-done' : ''}`} to={`/courses/${course.slug}/${ch.id}`}>
                        <span className="chapter-tile-n">{ch.order}</span>
                        <span className="chapter-tile-title">{ch.title}</span>
                        <div className="meter" aria-hidden="true"><span style={{ width: `${ch.percent}%` }} /></div>
                        <span className="faint">{ch.percent}%</span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          <aside className="dash-side stack" style={{ '--gap': '1.5rem' }}>
            <section className="panel goal">
              <ProgressRing value={goal} size="6rem" stroke={5} label={`Daily goal ${goal}%`} />
              <div><h2>Daily goal</h2><p className="muted">{u.xp_today} of {u.daily_goal} XP today</p></div>
            </section>
            <div className="stats">
              <div className="stat"><LuZap aria-hidden="true" className="stat-xp-icon" /><b>{u.xp}</b><span>Total XP</span></div>
              <div className="stat"><LuFlame aria-hidden="true" className="stat-streak-icon" /><b>{u.streak}</b><span>Day streak</span></div>
              <div className="stat"><LuTrophy aria-hidden="true" className="stat-rank-icon" /><b>#{u.rank}</b><span>Rank</span></div>
            </div>
            {rest.length > 0 && (
              <section><h2 className="section-h">Also for you</h2>
                <ul className="rows panel" role="list" style={{ padding: '0 0.5rem' }}>
                  {rest.map((r) => <li key={r.title}><Link className="row-link" to={r.link}><span className="grow"><b>{r.title}</b><br /><span className="faint">{r.subtitle}</span></span></Link></li>)}
                </ul></section>
            )}
            {data.badges.length > 0 && (
              <section><h2 className="section-h">Recent badges</h2><div className="chips">{data.badges.map((b) => <span key={b.code} className="badge badge-accent">{b.name}</span>)}</div></section>
            )}
          </aside>
        </div>
      )}
    </AppLayout>
  );
}
