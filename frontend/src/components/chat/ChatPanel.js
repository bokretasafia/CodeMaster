import React, { useEffect, useRef, useState } from 'react';
import { LuArrowUp, LuArrowUpRight } from 'react-icons/lu';
import { ai } from '../../api';
import { errorMessage } from '../../api/client';
import Markdown from '../ui/Markdown';
import { NavGlyph } from '../ui/Glyphs';

/** LLM chat. Works with a chapter / exercise context, or as the free AI Tutor. */
export default function ChatPanel({ chapterId, exerciseId, getCode, language, height = 520, suggestions = [], greeting }) {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const logRef = useRef(null);
  const inputRef = useRef(null);

  // scroll only the chat log itself, never the page
  useEffect(() => { if (logRef.current && (messages.length || busy)) logRef.current.scrollTop = logRef.current.scrollHeight; }, [messages, busy]);

  // grow the composer with its content, up to a cap
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [text]);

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
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); inputRef.current?.focus(); }
  };

  const reset = () => { setMessages([]); setSessionId(null); setError(''); inputRef.current?.focus(); };

  return (
    <div className="cm-chat" style={{ '--chat-h': typeof height === 'number' ? `${height}px` : height }}>
      <div className="cm-chat-head">
        <span className="cm-chat-avatar"><NavGlyph name="tutor" /></span>
        <div className="cm-chat-who">
          <b>AI tutor</b>
          <span className="cm-chat-status">{busy ? 'Thinking…' : 'Ready to help'}</span>
        </div>
        {messages.length > 0 && <button className="btn btn-quiet btn-sm cm-chat-new" onClick={reset}>New chat</button>}
      </div>

      <div className="cm-chat-log" aria-live="polite" ref={logRef}>
        {messages.length === 0 && (
          <div className="cm-chat-empty">
            <span className="cm-chat-empty-icon"><NavGlyph name="tutor" /></span>
            <h3>Ask anything about this topic</h3>
            <p>{greeting || 'Concepts, errors, or hints for your code — I explain at your level and never just hand over the answer.'}</p>
            {suggestions.length > 0 && (
              <div className="cm-chat-suggestions">
                {suggestions.map((s) => (
                  <button key={s} type="button" className="cm-suggestion" onClick={() => send(s)}>
                    <span>{s}</span>
                    <LuArrowUpRight aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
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

      <form className="cm-chat-composer" onSubmit={(e) => { e.preventDefault(); send(); }}>
        <textarea
          ref={inputRef} value={text} rows={1} placeholder="Ask a question" maxLength={4000}
          aria-label="Ask the AI tutor a question"
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
        />
        <div className="cm-chat-composer-bar">
          <span className="cm-chat-hint">Enter to send · Shift+Enter for a new line</span>
          <button type="submit" className="cm-send" aria-label="Send" title="Send" disabled={busy || !text.trim()}>
            <LuArrowUp aria-hidden="true" />
          </button>
        </div>
      </form>
    </div>
  );
}