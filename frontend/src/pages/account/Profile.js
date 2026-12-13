import React, { useRef } from 'react';
import { LuCamera, LuPencil } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import { auth, courses, learning } from '../../api';
import { errorMessage } from '../../api/client';
import defaultAvatar from '../../assets/images/profile.jpg';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { BADGES, CertIcon, FallbackBadgeIcon } from '../../utils/badges';
import { fmtDate } from '../../utils/format';

export default function Profile() {
  const { user, setUser } = useAuth();
  const { toast } = useNotify();
  const file = useRef(null);
  const favs = useAsync(() => courses.favorites(), []);
  const report = useAsync(() => learning.report(), []);
  const upload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { setUser(await auth.uploadAvatar(f)); toast('Photo updated'); } catch (ex) { toast(errorMessage(ex), 'error'); }
    e.target.value = '';
  };
  const earned = (report.data?.badges || []).filter((b) => b.earned_at);
  const nothingSaved = favs.data && favs.data.courses.length + favs.data.chapters.length === 0;

  return (
    <AppLayout title="Profile" documentTitle="Profile" actions={<Link className="btn" to="/editprofile"><LuPencil aria-hidden="true" />Edit profile</Link>}>
      <section className="panel profile-card">
        <div className="profile-photo">
          <img className="avatar avatar-xl" src={user?.avatar_url || defaultAvatar} alt={user?.username || ''} />
          <input ref={file} type="file" accept="image/*" hidden onChange={upload} aria-label="Upload photo" />
          <button className="btn btn-secondary btn-sm" onClick={() => file.current.click()}><LuCamera aria-hidden="true" />Change photo</button>
        </div>
        <div className="grow stack" style={{ '--gap': '0.75rem' }}>
          <div><h2>{user?.username}</h2><p className="muted">{user?.email}</p></div>
          <div className="chips"><span className="badge badge-accent">Programming: {user?.programming_level}</span><span className="badge">English: {user?.english_level}</span><span className="badge">Goal: {user?.goal?.replace(/_/g, ' ')}</span></div>
          {user?.bio ? <p>{user.bio}</p> : <p className="faint">No bio yet. Add one from Edit profile.</p>}
        </div>
      </section>

      <div className="stats mt-5">
        <div className="stat"><b>{user?.xp}</b><span>Total XP</span></div>
        <div className="stat"><b>{user?.current_streak}</b><span>Day streak</span></div>
        <div className="stat"><b>{user?.longest_streak}</b><span>Best streak</span></div>
        <div className="stat"><b>{report.data?.totals.exercises_completed ?? '-'}</b><span>Exercises passed</span></div>
      </div>
      <div className="cluster mt-4"><Link className="btn btn-secondary" to="/progress">Full progress report</Link></div>

      <div className="grid-2 mt-6" style={{ '--gap': '1.5rem' }}>
        <section className="panel">
          <h2 className="panel-title">Saved modules and favorite courses</h2>
          {nothingSaved && <p className="muted">Nothing saved yet. Use the star on a course or chapter to keep it here.</p>}
          <ul className="rows" role="list">
            {favs.data?.courses.map((c) => <li key={c.slug}><Link className="row-link" to={`/courses/${c.slug}`}><b>{c.name}</b><span className="badge">Course</span></Link></li>)}
            {favs.data?.chapters.map((c) => <li key={c.id}><Link className="row-link" to={`/courses/${c.course_slug}/${c.id}`}><span className="grow"><b>{c.title}</b><br /><span className="faint">{c.course}</span></span><span className="badge">{c.percent}%</span></Link></li>)}
          </ul>
        </section>
        <section className="panel">
          <h2 className="panel-title">Badges and certificates</h2>
          {earned.length === 0 && <p className="muted">No badges yet. Pass an exercise to earn your first.</p>}
          <div className="chips">{earned.map((b) => { const I = BADGES[b.code]?.icon || FallbackBadgeIcon; return <span key={b.code} className="badge badge-accent" title={b.description}><I aria-hidden="true" />{b.name}</span>; })}</div>
          <ul className="rows mt-4" role="list">
            {report.data?.certificates.map((c) => <li key={c.code}><Link className="row-link" to={`/certificate/${c.code}`}><CertIcon aria-hidden="true" size={18} /><span className="grow"><b>{c.course}</b></span><span className="faint">{fmtDate(c.issued_at)}</span></Link></li>)}
          </ul>
        </section>
      </div>
    </AppLayout>
  );
}
