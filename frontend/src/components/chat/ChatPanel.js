import React, { useEffect, useRef, useState } from 'react';
import { ai } from '../../api';
import { errorMessage } from '../../api/client';
import Markdown from '../ui/Markdown';

/** LLM chat. Works with a chapter / exercise context, or as the free AI Tutor. */
export default function ChatPanel({ chapterId, exerciseId, getCode, language, height = 460, suggestions = [], greeting }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const logRef = useRef(null);

  // scroll only the chat log itself, never the page
  useEffect(() => { if (logRef.current && (messages.length || busy)) logRef.current.scrollTop = logRef.current.scrollHeight; }, [messages, busy]);

  // restore the latest chapter conversation
  useEffect(() => {
    let alive = true;
    if (!chapterId) return undefined;
    ai.sessions({ chapter_id: chapterId }).then(async (list) => {
      if (!alive || !list.length) return;
      const s = await ai.session(list[0].id);
      if (alive) { setSessionId(s.id); setMessages(s.messages); }
    }).catch(() => {});
    return () => { alive = false; };
  }, [chapterId]);

  const send = async (msg) => {
    const content = (msg ?? text).trim();
    if (!content || busy) return;
    setText(''); setError(''); setBusy(true);
    setMessages((m) => [...m, { role: 'user', content }]);
    try {
      const r = await ai.chat({ message: content, session_id: sessionId, chapter_id: chapterId, exercise_id: exerciseId,
        code: getCode ? getCode() : undefined, language });
      setSessionId(r.session_id);
      setMessages((m) => [...m, { role: 'assistant', content: r.reply, offline: r.offline }]);
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  const reset = () => { setMessages([]); setSessionId(null); setError(''); };

  return (
    <div className="cm-chat" style={{ height }}>
      <div className="cm-chat-log" aria-live="polite" ref={logRef}>
        {messages.length === 0 && (
          <div className="cm-chat-empty">
            <p>{greeting || 'Ask me anything about this topic — concepts, errors, or hints for your code.'}</p>
            <div className="chips">{suggestions.map((s) => <button key={s} className="chip" onClick={() => send(s)}>{s}</button>)}</div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`cm-msg cm-msg-${m.role}`}>
            {m.role === 'assistant' ? <Markdown content={m.content} /> : <p>{m.content}</p>}
            {m.offline && <span className="badge badge-warn">offline tutor</span>}
          </div>
        ))}
        {busy && <div className="cm-msg cm-msg-assistant cm-typing"><span /><span /><span /></div>}
      </div>
      {error && <div className="error-text chat-err">{error}</div>}
      <div className="cm-chat-input">
        <textarea
          value={text} rows={2} placeholder="Ask a question" maxLength={4000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
        />
        <div className="cm-chat-actions">
          <button className="btn" onClick={() => send()} disabled={busy || !text.trim()}>Send</button>
          {messages.length > 0 && <button className="btn btn-secondary" onClick={reset}>New chat</button>}
        </div>
      </div>
    </div>
  );
}
