import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import { LEVELS } from '../../utils/format';

const GOALS = [['beginner_to_advanced', 'Beginner to advanced'], ['web_development', 'Web development'], ['data_science', 'Data science and AI'],
  ['interview_prep', 'Technical interview prep'], ['mobile_apps', 'Mobile apps'], ['systems', 'Systems and performance']];

export default function EditProfile() {
  const navigate = useNavigate();
  const { user, setUser } = useAuth();
  const { toast } = useNotify();
  const [f, setF] = useState({ username: user.username, bio: user.bio, programming_level: user.programming_level, english_level: user.english_level,
    goal: user.goal, daily_xp_goal: user.daily_xp_goal, ai_hints: user.preferences?.ai_hints !== false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const save = async (e) => {
    e.preventDefault();
    if (!f.username.trim()) return setError('Your name cannot be empty.');
    setBusy(true);
    try {
      setUser(await auth.updateMe({ username: f.username.trim(), bio: f.bio, programming_level: f.programming_level, english_level: f.english_level, goal: f.goal,
        daily_xp_goal: Number(f.daily_xp_goal) || 50, preferences: { ...(user.preferences || {}), ai_hints: f.ai_hints } }));
      toast('Profile saved'); navigate('/profile');
    } catch (ex) { setError(errorMessage(ex)); } finally { setBusy(false); }
  };

  return (
    <AppLayout title="Edit profile" back={{ to: '/profile', label: 'Profile' }} width="narrow" documentTitle="Edit profile">
      <form className="panel stack" onSubmit={save}>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="field"><label htmlFor="un">Name</label><input id="un" className="input" value={f.username} onChange={set('username')} /></div>
        <div className="field"><label htmlFor="bio">Bio</label><textarea id="bio" className="textarea" rows={3} maxLength={500} value={f.bio} onChange={set('bio')} /></div>
        <div className="grid-2" style={{ '--gap': '1rem' }}>
          <div className="field"><label htmlFor="pl">Programming level</label><select id="pl" className="select" value={f.programming_level} onChange={set('programming_level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
          <div className="field"><label htmlFor="el">English level</label><select id="el" className="select" value={f.english_level} onChange={set('english_level')}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></div>
        </div>
        <div className="field"><label htmlFor="goal">Learning goal</label><select id="goal" className="select" value={f.goal} onChange={set('goal')}>{GOALS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><span className="hint">Your learning path follows this goal.</span></div>
        <div className="field"><label htmlFor="dg">Daily XP goal</label><input id="dg" type="number" className="input" min={10} max={500} step={10} value={f.daily_xp_goal} onChange={set('daily_xp_goal')} /></div>
        <label className="check"><input type="checkbox" checked={f.ai_hints} onChange={set('ai_hints')} /> Use AI feedback on code submissions</label>
        <div className="cluster"><button className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button><button type="button" className="btn btn-secondary" onClick={() => navigate('/profile')}>Cancel</button></div>
      </form>
    </AppLayout>
  );
}
