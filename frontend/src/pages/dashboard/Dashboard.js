import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { learning } from '../../api';
import cppIcon from '../../assets/images/cpp.png';
import javaIcon from '../../assets/images/java.png';
import javascriptIcon from '../../assets/images/javascript.png';
import kotlinIcon from '../../assets/images/kotlin.png';
import pythonIcon from '../../assets/images/python.png';
import Sidebar from '../../components/layout/Sidebar';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const ICONS = { python: pythonIcon, javascript: javascriptIcon, java: javaIcon, cpp: cppIcon, kotlin: kotlinIcon };
const COLORS = ['#B75CFF', '#4CAF50', '#2196F3', '#FF9800'];
const TOP = ['home', 'courses', 'profile', 'tools', 'about us'];

function ChapterCircles({ chapters, onOpen }) {
  const refs = useRef([]);
  useEffect(() => {
    refs.current.forEach((el, i) => {
      if (!el || !chapters[i]) return;
      el.style.setProperty('--progress', '0%');
      void el.offsetWidth;
      el.style.setProperty('--progress', `${chapters[i].percent}%`);
    });
  }, [chapters]);
  const rows = [];
  for (let i = 0; i < chapters.length; i += 3) rows.push(chapters.slice(i, i + 3));
  return (
    <div className="chapters-outer-container">
      {rows.map((row, r) => (
        <div className="chapters-row" key={r}>
          {row.map((ch, k) => {
            const idx = r * 3 + k;
            return (
              <div key={ch.id} className="chapter-circle-wrapper" role="button" tabIndex={0} title={ch.title} onClick={() => onOpen(ch)} onKeyDown={(e) => e.key === 'Enter' && onOpen(ch)}>
                <div className="chapter-circle" style={{ '--color': COLORS[idx % COLORS.length] }}>
                  <div ref={(el) => { refs.current[idx] = el; }} className="chapter-progress-circle"></div>
                  <span className="progress-percent">{ch.percent}%</span>
                </div>
                <div className="chapter-label">Chapter {ch.order}</div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const { data, loading, error, reload } = useAsync(() => learning.dashboard(), []);
  const [sel, setSel] = useState(0);
  useDocumentTitle('Dashboard');

  const course = data?.courses[sel];
  const u = data?.user;
  const goalPct = u ? Math.min(100, Math.round((100 * u.xp_today) / Math.max(1, u.daily_goal))) : 0;

  return (
    <div className="dashboard-layout">
      <Sidebar />
      <div className="main-content-area">
        <div className="content-wrapper">
          <div className="rounded-white-container cm-dash-container">
            <div className="dashboard-navbar-container">
              <div className="dashboard-navbar">
                {TOP.map((route) => (
                  <button key={route} className={`nav-link ${location.pathname.includes(route.replace(' ', '-')) ? 'active' : ''}`} onClick={() => navigate(`/${route.replace(' ', '-')}`)}>{route}</button>
                ))}
              </div>
            </div>
            <PageState loading={loading} error={error} onRetry={reload} />
            {data && (
              <>
                <div className="cm-dash-stats">
                  <div className="cm-stat"><b>{u.xp}</b><span>XP</span></div>
                  <div className="cm-stat"><b>🔥 {u.streak}</b><span>day streak</span></div>
                  <div className="cm-stat"><b>#{u.rank}</b><span>rank</span></div>
                  <div className="cm-stat cm-stat-wide"><b>{u.xp_today}/{u.daily_goal} XP today</b>
                    <div className="cm-meter" role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100}><div style={{ width: `${goalPct}%` }} /></div></div>
                </div>
                <div className="languages-section">
                  <div className="languages-container">
                    {data.courses.map((c, i) => (
                      <div key={c.slug} role="tab" tabIndex={0} aria-selected={i === sel} className={`language-box ${i === sel ? 'highlighted' : ''}`} onClick={() => setSel(i)} onKeyDown={(e) => e.key === 'Enter' && setSel(i)}>{c.name}</div>
                    ))}
                  </div>
                </div>
                <div className="dashboard-middle-section">
                  <div className="chapters-section">
                    {course && <ChapterCircles chapters={course.chapters} onOpen={(ch) => navigate(`/courses/${course.slug}/${ch.id}`)} />}
                  </div>
                  <div className="progress-section">
                    <div className="progress-chart-compact">
                      {data.courses.map((c) => (
                        <div key={c.slug} className="language-row">
                          <div className="language-icon">{ICONS[c.slug] ? <img src={ICONS[c.slug]} alt={`${c.name} logo`} className="language-img" /> : <span className="cm-lang-fallback" aria-label={c.name}>{c.name[0]}</span>}</div>
                          <div className="progress-wrapper">
                            <div className="progress-bar" style={{ width: `${Math.max(c.progress, 8)}%`, backgroundColor: c.color }}><span className="progress-percent">{c.progress}%</span></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="cm-dash-recs">
                  <h3>Recommended for you</h3>
                  <div className="cm-recs">
                    {data.recommendations.map((r) => (
                      <button key={r.title} className="cm-rec" onClick={() => navigate(r.link)}><b>{r.title}</b><span>{r.subtitle}</span></button>
                    ))}
                  </div>
                  {data.badges.length > 0 && <div className="cm-badges">{data.badges.map((b) => <span key={b.code} className="cm-badge-chip">{b.icon} {b.name}</span>)}</div>}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
