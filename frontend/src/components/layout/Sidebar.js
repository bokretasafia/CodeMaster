import React from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import defaultAvatar from '../../assets/images/profile.jpg';
import { useAuth } from '../../context/AuthContext';
import { BrandMark, NavGlyph } from '../ui/Glyphs';

const GROUPS = [
  { title: 'Learn', items: [
    ['/dashboard', 'Dashboard', 'dashboard'], ['/courses', 'Courses', 'courses'], ['/learning-path', 'Learning path', 'path'],
    ['/tutor', 'AI tutor', 'tutor'], ['/resources', 'Articles', 'articles']] },
  { title: 'Practice', items: [
    ['/challenges', 'Challenges', 'challenges'], ['/tools', 'Tools', 'tools']] },
  { title: 'You', items: [
    ['/progress', 'Progress report', 'progress'], ['/leaderboard', 'Leaderboard', 'leaderboard'], ['/profile', 'Profile', 'profile'], ['/settings', 'Settings', 'settings']] },
];

const TOOL_PATHS = ['/tools', '/playground', '/debugger', '/optimizer', '/pair', '/interview', '/api-tools'];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const toolsActive = TOOL_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const groups = user?.is_mentor ? [...GROUPS, { title: 'Mentor', items: [['/mentor', 'Mentor dashboard', 'mentor']] }] : GROUPS;
  return (
    <aside className="sidebar" id="app-sidebar" aria-label="Main">
      <div className="sidebar-head">
        <NavLink to="/dashboard" className="sidebar-brand"><BrandMark />CodeMaster</NavLink>
        <Link to="/home" className="icon-btn sidebar-home-btn" aria-label="Landing page" title="Landing page"><NavGlyph name="globe" /></Link>
      </div>
      <nav className="sidebar-scroll" aria-label="Primary">
        {groups.map((g) => (
          <div className="nav-group" key={g.title}>
            <div className="nav-group-title" id={`grp-${g.title}`}>{g.title}</div>
            <div role="group" aria-labelledby={`grp-${g.title}`}>
              {g.items.map(([to, label, glyph]) => {
                const inner = (<><span className="nav-glyph"><NavGlyph name={glyph} /></span><span className="nav-label">{label}</span></>);
                return to === '/tools'
                  ? <Link key={to} to={to} className={`nav-item${toolsActive ? ' is-active' : ''}`} aria-current={toolsActive ? 'page' : undefined}>{inner}</Link>
                  : <NavLink key={to} to={to} className="nav-item">{inner}</NavLink>;
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="sidebar-user">
        <img className="avatar" src={user?.avatar_url || defaultAvatar} alt="" />
        <div className="sidebar-user-info"><b>{user?.username}</b><span>{user?.programming_level}</span></div>
        <button className="icon-btn" aria-label="Log out" title="Log out" onClick={async () => { await logout(); navigate('/login'); }}><NavGlyph name="logout" /></button>
      </div>
    </aside>
  );
}
