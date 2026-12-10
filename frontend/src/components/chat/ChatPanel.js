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
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }, [messages, busy]);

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
      <div className="cm-chat-log" aria-live="polite">
        {messages.length === 0 && (
          <div className="cm-chat-empty">
            <p>{greeting || 'Ask me anything about this topic — concepts, errors, or hints for your code.'}</p>
            <div className="cm-chips">{suggestions.map((s) => <button key={s} className="cm-chip" onClick={() => send(s)}>{s}</button>)}</div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`cm-msg cm-msg-${m.role}`}>
            {m.role === 'assistant' ? <Markdown content={m.content} /> : <p>{m.content}</p>}
            {m.offline && <span className="cm-badge cm-badge-warn">offline tutor</span>}
          </div>
        ))}
        {busy && <div className="cm-msg cm-msg-assistant cm-typing"><span /><span /><span /></div>}
        <div ref={end} />
      </div>
      {error && <div className="cm-error-text cm-chat-err">{error}</div>}
      <div className="cm-chat-input">
        <textarea
          value={text} rows={2} placeholder="Type your question… (Enter to send, Shift+Enter for a new line)" maxLength={4000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
        />
        <div className="cm-chat-actions">
          <button className="cm-btn" onClick={() => send()} disabled={busy || !text.trim()}>Send</button>
          {messages.length > 0 && <button className="cm-btn cm-btn-ghost" onClick={reset}>New chat</button>}
        </div>
      </div>
    </div>
  );
}
