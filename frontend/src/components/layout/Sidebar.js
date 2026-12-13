import React from 'react';
import {
  LuBot, LuBriefcase, LuBug, LuChartLine, LuGauge, LuGlobe, LuGraduationCap, LuLayoutDashboard, LuLibrary, LuLogOut, LuRoute,
  LuSettings, LuTarget, LuTerminal, LuTrophy, LuUser, LuUsers, LuFileText, LuBookOpen,
} from 'react-icons/lu';
import { NavLink, useNavigate } from 'react-router-dom';
import defaultAvatar from '../../assets/images/profile.jpg';
import { useAuth } from '../../context/AuthContext';

const GROUPS = [
  { title: 'Learn', items: [
    ['/dashboard', 'Dashboard', LuLayoutDashboard], ['/courses', 'Courses', LuBookOpen], ['/learning-path', 'Learning path', LuRoute],
    ['/tutor', 'AI tutor', LuBot], ['/resources', 'Articles', LuFileText]] },
  { title: 'Practice', items: [
    ['/challenges', 'Challenges', LuTarget], ['/playground', 'Playground', LuTerminal], ['/debugger', 'Debugger', LuBug],
    ['/optimizer', 'Optimizer', LuGauge], ['/pair', 'Pair programming', LuUsers], ['/interview', 'Interview prep', LuBriefcase], ['/api-tools', 'API and SQL lab', LuGlobe]] },
  { title: 'You', items: [
    ['/progress', 'Progress report', LuChartLine], ['/leaderboard', 'Leaderboard', LuTrophy], ['/profile', 'Profile', LuUser], ['/settings', 'Settings', LuSettings]] },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const groups = user?.is_mentor ? [...GROUPS, { title: 'Mentor', items: [['/mentor', 'Mentor dashboard', LuGraduationCap]] }] : GROUPS;
  return (
    <aside className="sidebar" id="app-sidebar" aria-label="Main">
      <NavLink to="/dashboard" className="sidebar-brand"><span className="brand-mark" aria-hidden="true"><LuLibrary /></span>CodeMaster</NavLink>
      <nav className="sidebar-scroll" aria-label="Primary">
        {groups.map((g) => (
          <div className="nav-group" key={g.title}>
            <div className="nav-group-title" id={`grp-${g.title}`}>{g.title}</div>
            <div role="group" aria-labelledby={`grp-${g.title}`}>
              {g.items.map(([to, label, Icon]) => <NavLink key={to} to={to} className="nav-item"><Icon aria-hidden="true" />{label}</NavLink>)}
            </div>
          </div>
        ))}
      </nav>
      <div className="sidebar-user">
        <img className="avatar" src={user?.avatar_url || defaultAvatar} alt="" />
        <div className="sidebar-user-info"><b>{user?.username}</b><span>{user?.programming_level}</span></div>
        <button className="icon-btn" aria-label="Log out" title="Log out" onClick={async () => { await logout(); navigate('/login'); }}><LuLogOut /></button>
      </div>
    </aside>
  );
}
