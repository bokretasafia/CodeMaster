import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { pair } from '../../api';
import { errorMessage } from '../../api/client';
import { WS_URL, tokens } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import AppShell from '../../components/layout/AppShell';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { LANGUAGES } from '../../utils/format';

export function PairLobby() {
  const navigate = useNavigate();
  const { toast } = useNotify();
  const [code, setCode] = useState('');
  const [lang, setLang] = useState('python');
  const rooms = useAsync(() => pair.rooms(), []);
  const create = async () => { try { const r = await pair.create({ language: lang }); navigate(`/pair/${r.code}`); } catch (e) { toast(errorMessage(e), 'error', 6000); } };
  const join = async (e) => { e.preventDefault(); try { const r = await pair.join(code.trim()); navigate(`/pair/${r.code}`); } catch (ex) { toast(errorMessage(ex), 'error'); } };
  return (
    <AppShell title="Pair Programming" subtitle="Code together in real time. One person drives, the other navigates — swap whenever you like.">
      <div className="cm-two">
        <section className="cm-card"><h2 className="cm-h2">Start a session</h2>
          <div className="cm-row"><select className="cm-select" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
            <button className="cm-btn" onClick={create}>Create room</button></div>
          <p className="cm-muted">You'll get a 6-character code to share with your partner.</p></section>
        <section className="cm-card"><h2 className="cm-h2">Join with a code</h2>
          <form className="cm-row" onSubmit={join}><input className="cm-input cm-code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} placeholder="ABC123" aria-label="Room code" />
            <button className="cm-btn" disabled={code.length !== 6}>Join</button></form></section>
      </div>
      <h2 className="cm-h2">My open rooms</h2>
      <ul className="cm-links">{(rooms.data || []).map((r) => <li key={r.code}><a href={`/pair/${r.code}`} onClick={(e) => { e.preventDefault(); navigate(`/pair/${r.code}`); }}><b>{r.code}</b></a> — {r.language}, {r.participants.join(' & ')}</li>)}
        {rooms.data?.length === 0 && <li className="cm-muted">No open rooms.</li>}</ul>
    </AppShell>
  );
}

export function PairRoom() {
  const { code } = useParams();
  const navigate = useNavigate();
  const { toast } = useNotify();
  const ws = useRef(null);
  const [st, setSt] = useState(null);       // {me, driver, participants, language, host}
  const [text, setText] = useState('');
  const [chat, setChat] = useState([]);
  const [msg, setMsg] = useState('');
  const [out, setOut] = useState(null);
  const [status, setStatus] = useState('connecting');
  const [request, setRequest] = useState(null);
  const lastSent = useRef(0);
  const timer = useRef(null);
  const logEnd = useRef(null);

  const send = useCallback((o) => { if (ws.current?.readyState === 1) ws.current.send(JSON.stringify(o)); }, []);

  useEffect(() => {
    const sock = new WebSocket(`${WS_URL}/ws/pair/${code}/?token=${encodeURIComponent(tokens.access || '')}`);
    ws.current = sock;
    sock.onopen = () => setStatus('connected');
    sock.onclose = (e) => setStatus(e.code === 4403 ? 'denied' : e.code === 4401 ? 'unauthorized' : 'disconnected');
    sock.onmessage = (ev) => {
      const m = JSON.parse(ev.data);
      if (m.type === 'state') { setSt({ me: m.me, driver: m.driver, participants: m.participants, language: m.language, host: m.host, exercise: m.exercise }); setText(m.code); setChat(m.chat); }
      else if (m.type === 'presence') { setSt((s) => s && { ...s, participants: m.participants, driver: m.driver }); if (m.left) toast(`${m.left} left the room`); }
      else if (m.type === 'code') setText(m.code);
      else if (m.type === 'chat') setChat((c) => [...c, m]);
      else if (m.type === 'language') setSt((s) => s && { ...s, language: m.language });
      else if (m.type === 'driver') { setSt((s) => s && { ...s, driver: m.driver }); setRequest(null); }
      else if (m.type === 'control_request') setRequest(m);
      else if (m.type === 'run_result') { setOut(m.result); toast(`${m.by} ran the code`); }
      else if (m.type === 'error') toast(m.message, 'error');
    };
    return () => { clearTimeout(timer.current); sock.close(); };
  }, [code, toast]);
  useEffect(() => { logEnd.current?.scrollIntoView({ block: 'nearest' }); }, [chat]);

  const isDriver = st && st.driver === st.me;
  const other = st?.participants.find((p) => p.id !== st.me);
  const onChange = (v) => {
    setText(v);
    clearTimeout(timer.current);
    const wait = Math.max(0, 120 - (Date.now() - lastSent.current));
    timer.current = setTimeout(() => { lastSent.current = Date.now(); send({ type: 'code', code: v }); }, wait);
  };
  const submitChat = (e) => { e.preventDefault(); if (msg.trim()) { send({ type: 'chat', text: msg }); setMsg(''); } };

  if (['denied', 'unauthorized'].includes(status)) {
    return <AppShell title="Pair Programming"><p className="cm-error-text">{status === 'denied' ? 'This room is full, closed or does not exist.' : 'Please log in again.'}</p><button className="cm-btn" onClick={() => navigate('/pair')}>Back to lobby</button></AppShell>;
  }
  return (
    <AppShell title={`Room ${code}`} subtitle={other ? `Pairing with ${other.username}` : 'Waiting for your partner… share this code'} wide
      actions={<><span className={`cm-badge ${status === 'connected' ? '' : 'cm-badge-warn'}`}>{status}</span><button className="cm-btn cm-btn-ghost" onClick={() => navigate('/pair')}>Leave</button></>}>
      {st && (
        <>
          <div className="cm-row">
            <span className="cm-badge">{isDriver ? '⌨️ You are the driver' : `👀 ${st.participants.find((p) => p.id === st.driver)?.username || 'Partner'} is driving`}</span>
            <select className="cm-select" value={st.language} disabled={!isDriver} onChange={(e) => send({ type: 'language', language: e.target.value })} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
            <button className="cm-btn" onClick={() => send({ type: 'run' })}>▶ Run for both</button>
            {!isDriver && <button className="cm-btn cm-btn-ghost" onClick={() => { send({ type: 'request_control' }); toast('Control requested'); }}>✋ Request control</button>}
            {isDriver && other && <button className="cm-btn cm-btn-ghost" onClick={() => send({ type: 'pass_control', to: other.id })}>⇄ Pass control to {other.username}</button>}
            {st.exercise && <span className="cm-muted">Task: {st.exercise.name}</span>}
          </div>
          {request && isDriver && <div className="cm-note">✋ {request.username} wants to drive. <button className="cm-btn" onClick={() => send({ type: 'pass_control', to: request.from })}>Hand over</button></div>}
          <div className="cm-split">
            <div className="cm-grow">
              <CodeEditor value={text} onChange={onChange} language={st.language} readOnly={!isDriver} minHeight={320} onRun={() => send({ type: 'run' })} />
              <OutputPanel result={out} />
            </div>
            <aside className="cm-card cm-pair-chat">
              <b>Chat</b>
              <div className="cm-chat-log cm-pair-log">{chat.map((c, i) => <div key={i} className={`cm-msg ${c.user_id === st.me ? 'cm-msg-user' : 'cm-msg-assistant'}`}><small>{c.user}</small><p>{c.text}</p></div>)}<div ref={logEnd} /></div>
              <form className="cm-row" onSubmit={submitChat}><input className="cm-input cm-grow" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} placeholder="Message…" aria-label="Chat message" /><button className="cm-btn">Send</button></form>
            </aside>
          </div>
        </>
      )}
      {!st && status === 'connecting' && <p>Connecting…</p>}
      {status === 'disconnected' && <p className="cm-error-text">Connection lost. <button className="cm-btn" onClick={() => window.location.reload()}>Reconnect</button></p>}
    </AppShell>
  );
}
