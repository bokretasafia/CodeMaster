import React, { useEffect, useState } from 'react';
import { ai } from '../../api';
import ChatPanel from '../../components/chat/ChatPanel';
import AppShell from '../../components/layout/AppShell';

/** Free-form AI tutor: previous conversations on the left, chat on the right. */
export default function Tutor() {
  const [sessions, setSessions] = useState([]);
  const [key, setKey] = useState(0);
  useEffect(() => { ai.sessions({ kind: 'tutor' }).then(setSessions).catch(() => {}); }, [key]);
  return (
    <AppShell title="AI Tutor" subtitle="Ask coding questions, get explanations, examples and hints — adapted to your level.">
      <div className="cm-split">
        <aside className="cm-card cm-history">
          <b>Recent chats</b>
          {sessions.length === 0 && <p className="cm-muted">No chats yet.</p>}
          <ul>{sessions.map((s) => <li key={s.id}>{s.title}</li>)}</ul>
        </aside>
        <div className="cm-grow">
          <ChatPanel key={key} height={560} suggestions={['What is the difference between a list and a dictionary?', 'Explain recursion with an example', 'How do I read input in Java?', 'What is Big-O?']} />
          <button className="cm-btn cm-btn-ghost" onClick={() => setKey(key + 1)}>↻ Refresh history</button>
        </div>
      </div>
    </AppShell>
  );
}
