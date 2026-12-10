import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import defaultAvatar from '../../assets/images/profile.jpg';
import { useAuth } from '../../context/AuthContext';

const ITEMS = [
  { path: '/profile', icon: '📊', label: 'Profile' },
  { path: '/dashboard', icon: '📈', label: 'Dashboard' },
  { path: '/learning-path', icon: '🗺️', label: 'Learning Path' },
  { path: '/tutor', icon: '🤖', label: 'AI Tutor' },
  { path: '/challenges', icon: '🎯', label: 'Challenges' },
  { path: '/playground', icon: '💻', label: 'Playground' },
  { path: '/tools', icon: '🧰', label: 'All Tools' },
  { path: '/leaderboard', icon: '🏅', label: 'Leaderboard' },
  { path: '/progress', icon: '📉', label: 'Progress Report' },
  { path: '/settings', icon: '⚙️', label: 'Settings' },
];

const Sidebar = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const items = user?.is_mentor ? [...ITEMS.slice(0, 9), { path: '/mentor', icon: '🎓', label: 'Mentor' }, ITEMS[9]] : ITEMS;
  const active = (p) => pathname === p || (p !== '/' && pathname.startsWith(`${p}/`));

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="user-profile" onClick={() => navigate('/profile')}>
          <img src={user?.avatar_url || defaultAvatar} alt="Profile" className="avatar" />
          <div className="user-info">
            <h3>{user?.username || 'Guest'}</h3>
            <p>{user ? `${user.xp} XP · 🔥 ${user.current_streak}` : 'User Profile'}</p>
          </div>
          <span className="dropdown-arrow">▼</span>
        </div>
      </div>
      <nav className="sidebar-menu">
        <ul className="cm-sidebar-list">
          {items.map((it) => (
            <li key={it.path} className={active(it.path) ? 'active' : ''} onClick={() => navigate(it.path)}>
              <span className="icon">{it.icon}</span>
              <span className="menu-text">{it.label}</span>
            </li>
          ))}
        </ul>
        <div className="menu-footer">
          <li className="logout-item" onClick={async () => { await logout(); navigate('/login'); }}>
            <span className="icon">🚪</span>
            <span className="menu-text">Log out</span>
          </li>
        </div>
      </nav>
    </div>
  );
};
export default Sidebar;
