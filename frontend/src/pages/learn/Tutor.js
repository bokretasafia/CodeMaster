import React, { useEffect, useState } from 'react';
import { LuRefreshCw } from 'react-icons/lu';
import { ai } from '../../api';
import ChatPanel from '../../components/chat/ChatPanel';
import AppLayout from '../../components/layout/AppLayout';

export default function Tutor() {
  const [sessions, setSessions] = useState([]);
  const [key, setKey] = useState(0);
  useEffect(() => { ai.sessions({ kind: 'tutor' }).then(setSessions).catch(() => {}); }, [key]);
  return (
    <AppLayout title="AI tutor" subtitle="Ask coding questions and get explanations, examples and hints that match your level." documentTitle="AI tutor" width="wide">
      <div className="split">
        <aside className="panel side-list" aria-label="Recent chats">
          <h2 className="panel-title">Recent chats</h2>
          {sessions.length === 0 ? <p className="muted">No chats yet.</p> : <ul className="rows" role="list">{sessions.map((s) => <li key={s.id}>{s.title}</li>)}</ul>}
          <button className="btn btn-quiet btn-sm mt-4" onClick={() => setKey(key + 1)}><LuRefreshCw aria-hidden="true" />Refresh</button>
        </aside>
        <div className="grow"><ChatPanel key={key} height={600} suggestions={['What is the difference between a list and a dictionary?', 'Explain recursion with an example', 'How do I read input in Java?', 'What is Big-O?']} /></div>
      </div>
    </AppLayout>
  );
}
