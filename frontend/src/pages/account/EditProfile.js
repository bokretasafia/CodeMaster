import React, { useState } from 'react';
import { FaEdit } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import defaultAvatar from '../../assets/images/profile.jpg';
import Navbar from '../../components/layout/NavbarProfile';
import Sidebar from '../../components/layout/Sidebar';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { LEVELS } from '../../utils/format';

const GOALS = [['beginner_to_advanced', 'Beginner to Advanced'], ['web_development', 'Web Development'], ['data_science', 'Data Science & AI'],
  ['interview_prep', 'Technical Interview Prep'], ['mobile_apps', 'Mobile Apps'], ['systems', 'Systems & Performance']];

export default function EditProfile() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { toast } = useNotify();
  const [f, setF] = useState({ username: user.username, bio: user.bio, programming_level: user.programming_level, english_level: user.english_level,
    goal: user.goal, daily_xp_goal: user.daily_xp_goal, ai_hints: user.preferences?.ai_hints !== false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useDocumentTitle('Edit profile');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async () => {
    if (!f.username.trim()) return setError('User name is required');
    setBusy(true);
    try {
      setUser(await auth.updateMe({ username: f.username.trim(), bio: f.bio, programming_level: f.programming_level, english_level: f.english_level, goal: f.goal,
        daily_xp_goal: Number(f.daily_xp_goal) || 50, preferences: { ...(user.preferences || {}), ai_hints: f.ai_hints } }));
      toast('Profile updated');
      navigate('/profile');
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <div className="profileee-container">
      <Sidebar />
      <div className="main-content">
        <div className="profileee-content">
          <div>
            <h1 className="section-title">Personal Details</h1>
            <div className="profilee-main">
              <div className="profile-left">
                <div className="profile-img-wrapper">
                  <img src={user.avatar_url || defaultAvatar} alt="Profile" className="profile-img" />
                  <button className="edit-photo-btn" onClick={() => navigate('/profile')}><FaEdit /> Edit Photo</button>
                </div>
              </div>
              <div className="profilee-right">
                <h2 className="labelyl">Edit Profile</h2>
                {error && <div className="error-message" role="alert">{error}</div>}
                <div className="formmmi-group"><label className="labellly" htmlFor="un">User Name</label><input id="un" type="text" value={f.username} onChange={set('username')} className="input-field" /></div>
                <div className="formmi-group"><label className="labellly" htmlFor="bio">My Bio</label><textarea id="bio" value={f.bio} onChange={set('bio')} className="input-field" rows={3} maxLength={500} /></div>
                <div className="formmi-group"><label className="labellly" htmlFor="pl">Programming Level</label>
                  <select id="pl" className="input-field" value={f.programming_level} onChange={set('programming_level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
                <div className="formmi-group"><label className="labellly" htmlFor="el">English Level</label>
                  <select id="el" className="input-field" value={f.english_level} onChange={set('english_level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
                <div className="formmi-group"><label className="labellly" htmlFor="goal">Learning goal</label>
                  <select id="goal" className="input-field" value={f.goal} onChange={set('goal')}>{GOALS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
                <div className="formmi-group"><label className="labellly" htmlFor="dg">Daily XP goal</label><input id="dg" type="number" min={10} max={500} step={10} value={f.daily_xp_goal} onChange={set('daily_xp_goal')} className="input-field" /></div>
                <div className="formmi-group"><label className="labellly"><input type="checkbox" checked={f.ai_hints} onChange={set('ai_hints')} /> Use AI feedback on code submissions</label></div>
                <button className="edit-profile-bttn" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Edit'}</button>
              </div>
            </div>
          </div>
          <div className="navbar-wrapper"><Navbar /></div>
        </div>
      </div>
    </div>
  );
}
