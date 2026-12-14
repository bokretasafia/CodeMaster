import React from 'react';
import { LuBot, LuBriefcase, LuBug, LuChartLine, LuClipboardCheck, LuFileText, LuGauge, LuGlobe, LuGraduationCap, LuRoute, LuTarget, LuTerminal, LuTrophy, LuUsers } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';

const GROUPS = [
  ['Guidance', [
    ['/learning-path', LuRoute, 'Learning path', 'A roadmap for your goal, with your progress on each step.'],
    ['/tutor', LuBot, 'AI tutor', 'Ask coding questions and get explanations and hints.'],
    ['/assessment', LuClipboardCheck, 'Skill assessment', 'A short quiz that finds your level.']]],
  ['Practice', [
    ['/challenges', LuTarget, 'Personalised challenges', 'Daily and weekly tasks that target your weak spots.'],
    ['/playground', LuTerminal, 'Coding playground', 'Write, run and save snippets in six languages.'],
    ['/debugger', LuBug, 'Error debugger', 'Run broken code and get the errors explained.'],
    ['/optimizer', LuGauge, 'Code optimizer', 'Efficiency, readability and best-practice review.']]],
  ['Work with others and prepare', [
    ['/pair', LuUsers, 'Pair programming', 'Code with a friend in real time, with chat.'],
    ['/interview', LuBriefcase, 'Interview prep', 'Timed coding tests with hidden test cases.'],
    ['/api-tools', LuGlobe, 'API and SQL lab', 'Test HTTP APIs, practise SQL, explore libraries.']]],
  ['Progress and reading', [
    ['/progress', LuChartLine, 'Progress report', 'Detailed analytics of your learning.'],
    ['/leaderboard', LuTrophy, 'Leaderboard and streaks', 'Points, daily streaks and rankings.'],
    ['/resources', LuFileText, 'Articles', 'Debugging, algorithms, tools and careers.']]],
];

export default function ToolsHub() {
  const { user } = useAuth();
  const groups = user?.is_mentor ? [...GROUPS, ['Mentor', [['/mentor', LuGraduationCap, 'Mentor dashboard', 'Student overview and exercise moderation.']]]] : GROUPS;
  return (
    <AppLayout title="All tools" subtitle="Everything CodeMaster offers beyond the courses." documentTitle="All tools">
      <div className="stack" style={{ '--gap': '2rem' }}>
        {groups.map(([title, items]) => (
          <section key={title}>
            <h2 className="section-h">{title}</h2>
            <div className="grid-auto" style={{ '--min': '17.5rem' }}>
              {items.map(([to, Icon, name, desc]) => (
                <Link key={to} to={to} className="tool-tile"><span className="tool-tile-icon"><Icon aria-hidden="true" /></span><div><b>{name}</b><p className="muted">{desc}</p></div></Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </AppLayout>
  );
}
