import React from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../../components/layout/AppShell';
import { useAuth } from '../../context/AuthContext';

const TOOLS = [
  ['/learning-path', '🗺️', 'Learning Path', 'A roadmap for your goal, with your progress on each step.'],
  ['/tutor', '🤖', 'AI Tutor', 'Chat with an AI that explains concepts and gives hints.'],
  ['/challenges', '🎯', 'Personalised Challenges', 'Daily and weekly tasks that target your weak spots.'],
  ['/debugger', '🐞', 'Error Debugger', 'Run broken code and get the errors explained and fixed.'],
  ['/playground', '💻', 'Coding Playground', 'Write, run and save snippets in six languages.'],
  ['/pair', '🤝', 'Pair Programming', 'Code with a friend in real time with chat.'],
  ['/leaderboard', '🏅', 'Leaderboard & Streaks', 'Points, daily streaks and rankings.'],
  ['/optimizer', '⚡', 'Code Optimizer', 'Efficiency, readability and best-practice review.'],
  ['/interview', '💼', 'Interview Prep', 'Timed coding tests with hidden test cases.'],
  ['/api-tools', '🌐', 'API & SQL Lab', 'Test HTTP APIs, practise SQL and explore libraries.'],
  ['/resources', '📄', 'Resources', 'Articles on debugging, algorithms, tools and careers.'],
  ['/assessment', '📝', 'Skill Assessment', 'A short quiz that finds your level.'],
  ['/progress', '📉', 'Progress Report', 'Detailed analytics of your learning.'],
];

export default function ToolsHub() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const items = user?.is_mentor ? [...TOOLS, ['/mentor', '🎓', 'Mentor Dashboard', 'Student overview and exercise moderation.']] : TOOLS;
  return (
    <AppShell title="All Tools" subtitle="Everything CodeMaster offers beyond the courses.">
      <div className="cm-grid">
        {items.map(([path, icon, name, desc]) => (
          <button key={path} className="cm-card cm-tool" onClick={() => navigate(path)}><span className="cm-tool-icon">{icon}</span><b>{name}</b><span>{desc}</span></button>
        ))}
      </div>
    </AppShell>
  );
}
