import React, { useState } from 'react';
import { learning } from '../../api';
import defaultAvatar from '../../assets/images/profile.jpg';
import AppLayout from '../../components/layout/AppLayout';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';

const SCOPES = [['weekly', 'This week'], ['all', 'All time'], ['streak', 'Streaks']];

export default function Leaderboard() {
  const [scope, setScope] = useState('weekly');
  const { data, loading, error, reload } = useAsync(() => learning.leaderboard(scope), [scope]);
  const unit = scope === 'streak' ? 'days' : 'XP';
  return (
    <AppLayout title="Leaderboard and streaks" subtitle="Stay consistent, earn XP, climb the ranks." documentTitle="Leaderboard">
      <div className="tabs" role="tablist">{SCOPES.map(([k, l]) => <button key={k} className="tab" role="tab" aria-selected={scope === k} onClick={() => setScope(k)}>{l}</button>)}</div>
      <PageState loading={loading} error={error} onRetry={reload} />
      {data && (
        <>
          <div className="stats">
            <div className="stat"><b>#{data.me.rank}</b><span>your rank</span></div>
            <div className="stat"><b>{data.me.value} {unit}</b><span>{SCOPES.find((s) => s[0] === scope)[1].toLowerCase()}</span></div>
            <div className="stat"><b>{data.me.streak}</b><span>current streak</span></div>
            <div className="stat"><b>{data.me.longest_streak}</b><span>best streak</span></div>
          </div>
          <div className="table-wrap mt-5"><table className="table">
            <caption className="sr-only">Top learners</caption>
            <thead><tr><th scope="col">Rank</th><th scope="col">Learner</th><th scope="col">Level</th><th scope="col">Streak</th><th scope="col">{unit}</th></tr></thead>
            <tbody>
              {data.entries.map((e) => (
                <tr key={e.rank} className={e.is_me ? 'me' : ''}>
                  <td><span className={`rank rank-${e.rank}`}>{e.rank}</span></td>
                  <td><span className="cluster" style={{ '--gap': '0.6rem', flexWrap: 'nowrap' }}><img src={e.avatar || defaultAvatar} alt="" className="avatar avatar-sm" />{e.username}{e.is_me && <span className="badge badge-accent">You</span>}</span></td>
                  <td>{e.level}</td><td>{e.streak} days</td><td><b>{e.value}</b></td>
                </tr>
              ))}
              {data.entries.length === 0 && <tr><td colSpan={5}>Nobody has earned XP yet. Be the first.</td></tr>}
            </tbody>
          </table></div>
        </>
      )}
    </AppLayout>
  );
}
