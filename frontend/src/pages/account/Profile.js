import React, { useRef } from 'react';
import { FaEdit } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { auth, courses, learning } from '../../api';
import { errorMessage } from '../../api/client';
import defaultAvatar from '../../assets/images/profile.jpg';
import Navbar from '../../components/layout/NavbarProfile';
import Sidebar from '../../components/layout/Sidebar';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { BADGES } from '../../utils/badges';
import { fmtDate } from '../../utils/format';

export default function Profile() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { toast } = useNotify();
  const file = useRef(null);
  const favs = useAsync(() => courses.favorites(), []);
  const report = useAsync(() => learning.report(), []);
  useDocumentTitle('Profile');

  const upload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    try { setUser(await auth.uploadAvatar(f)); toast('Photo updated'); } catch (ex) { toast(errorMessage(ex), 'error'); }
    e.target.value = '';
  };
  const earned = (report.data?.badges || []).filter((b) => b.earned_at);

  return (
    <div className="profile-container">
      <Sidebar />
      <div className="main-content">
        <div className="profile-content">
          <div>
            <h1 className="section-title">Personal Details</h1>
            <div className="profile-main">
              <div className="profile-left">
                <div className="profile-img-wrapper">
                  <img src={user?.avatar_url || defaultAvatar} alt="Profile" className="profile-img" />
                  <input ref={file} type="file" accept="image/*" hidden onChange={upload} aria-label="Upload photo" />
                  <button className="edit-photo-btn" onClick={() => file.current.click()}><FaEdit /> Edit Photo</button>
                </div>
              </div>
              <div className="profile-right">
                <div className="info-group"><h2 className="label">User Name</h2><p className="value">{user?.username}</p></div>
                <div className="info-group"><h2 className="label">My Bio</h2><p className="value">{user?.bio}</p></div>
                <div className="info-group"><h2 className="label">Programming Level</h2><p className="value">{user?.programming_level}</p></div>
                <div className="info-group"><h2 className="label">English Level</h2><p className="value">{user?.english_level}</p></div>
                <div className="info-group"><h2 className="label">Contact Details</h2><p className="valuee">Email</p><p className="value">{user?.email}</p></div>
                <button className="edit-profile-btn" onClick={() => navigate('/editprofile')}>Edit</button>
              </div>
            </div>
          </div>
          <div className="cm-profile-extra">
            <div className="cm-card-glass">
              <h2>Progress</h2>
              <p>⭐ {user?.xp} XP · 🔥 {user?.current_streak}-day streak (best {user?.longest_streak}) · 🎯 {user?.goal?.replace(/_/g, ' ')}</p>
              <button className="cm-btn" onClick={() => navigate('/progress')}>Full progress report</button>
            </div>
            <div className="cm-card-glass">
              <h2>Saved modules &amp; favorite courses</h2>
              {favs.data && favs.data.courses.length + favs.data.chapters.length === 0 && <p>Nothing saved yet. Use ★ on courses and chapters.</p>}
              <ul className="cm-links">
                {favs.data?.courses.map((c) => <li key={c.slug}>⭐ <a href={`/courses/${c.slug}`} onClick={(e) => { e.preventDefault(); navigate(`/courses/${c.slug}`); }}>{c.name}</a></li>)}
                {favs.data?.chapters.map((c) => <li key={c.id}>📘 <a href={`/courses/${c.course_slug}/${c.id}`} onClick={(e) => { e.preventDefault(); navigate(`/courses/${c.course_slug}/${c.id}`); }}>{c.course}: {c.title}</a> <span className="cm-muted-light">({c.percent}%)</span></li>)}
              </ul>
            </div>
            <div className="cm-card-glass">
              <h2>Badges &amp; certificates</h2>
              <div className="cm-badges">{earned.length === 0 && <span>No badges yet — pass an exercise to earn your first.</span>}
                {earned.map((b) => <span key={b.code} className="cm-badge-chip" title={b.description}>{BADGES[b.code]?.icon} {b.name}</span>)}</div>
              <ul className="cm-links">
                {report.data?.certificates.map((c) => <li key={c.code}>🎓 <a href={`/certificate/${c.code}`} onClick={(e) => { e.preventDefault(); navigate(`/certificate/${c.code}`); }}>{c.course}</a> <span className="cm-muted-light">({fmtDate(c.issued_at)})</span></li>)}
              </ul>
            </div>
          </div>
          <div className="navbar-wrapper"><Navbar /></div>
        </div>
      </div>
    </div>
  );
}
