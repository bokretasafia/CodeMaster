import React, { useState } from 'react';
import { learning } from '../../api';
import defaultAvatar from '../../assets/images/profile.jpg';
import AppShell from '../../components/layout/AppShell';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';

const SCOPES = [['weekly', 'This week'], ['all', 'All time'], ['streak', 'Streaks']];
const MEDAL = ['🥇', '🥈', '🥉'];

export default function Leaderboard() {
  const [scope, setScope] = useState('weekly');
  const { data, loading, error, reload } = useAsync(() => learning.leaderboard(scope), [scope]);
  const unit = scope === 'streak' ? 'days' : 'XP';
  return (
    <AppShell title="Leaderboard & Streaks" subtitle="Stay consistent, earn XP, climb the ranks.">
      <div className="cm-tabs" role="tablist">{SCOPES.map(([k, l]) => <button key={k} role="tab" aria-selected={scope === k} className={scope === k ? 'on' : ''} onClick={() => setScope(k)}>{l}</button>)}</div>
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && (
        <>
          <div className="cm-stats-cards">
            <div className="cm-stat"><b>#{data.me.rank}</b><span>your rank</span></div>
            <div className="cm-stat"><b>{data.me.value} {unit}</b><span>{SCOPES.find((s) => s[0] === scope)[1].toLowerCase()}</span></div>
            <div className="cm-stat"><b>🔥 {data.me.streak}</b><span>current streak</span></div>
            <div className="cm-stat"><b>🏆 {data.me.longest_streak}</b><span>best streak</span></div>
          </div>
          <table className="cm-table">
            <thead><tr><th>#</th><th>Learner</th><th>Level</th><th>Streak</th><th>{unit}</th></tr></thead>
            <tbody>
              {data.entries.map((e) => (
                <tr key={e.rank} className={e.is_me ? 'cm-me' : ''}>
                  <td>{MEDAL[e.rank - 1] || e.rank}</td>
                  <td><img src={e.avatar || defaultAvatar} alt="" className="cm-avatar-sm" /> {e.username}{e.is_me && ' (you)'}</td>
                  <td>{e.level}</td><td>🔥 {e.streak}</td><td><b>{e.value}</b></td>
                </tr>
              ))}
              {data.entries.length === 0 && <tr><td colSpan={5}>Nobody has earned XP yet — be the first!</td></tr>}
            </tbody>
          </table>
        </>
      )}
    </AppShell>
  );
}
