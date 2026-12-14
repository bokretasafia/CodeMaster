import React, { useCallback, useEffect, useRef, useState } from 'react';
import { LuArrowLeftRight, LuHand, LuPlay, LuSend } from 'react-icons/lu';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { pair } from '../../api';
import { errorMessage, WS_URL, tokens } from '../../api/client';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import AppLayout from '../../components/layout/AppLayout';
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
    <AppLayout title="Pair programming" subtitle="Code together in real time. One person drives, the other navigates, and you can swap whenever you like." back={{ to: '/tools', label: 'All tools' }} documentTitle="Pair programming">
      <div className="pair-steps" role="list" aria-label="How pairing works">
        <div className="pair-step" role="listitem"><span className="pair-step-n" aria-hidden="true">1</span><div><b>Create or join a room</b><p className="muted">Pick a language and share the six-character code with your partner.</p></div></div>
        <div className="pair-step" role="listitem"><span className="pair-step-n" aria-hidden="true">2</span><div><b>The driver types</b><p className="muted">One person writes the code. Both of you see every keystroke live.</p></div></div>
        <div className="pair-step" role="listitem"><span className="pair-step-n" aria-hidden="true">3</span><div><b>The navigator guides</b><p className="muted">The other reviews, asks questions and plans ahead. Swap roles whenever you like.</p></div></div>
      </div>
      <div className="grid-2" style={{ '--gap': '1.5rem' }}>
        <section className="panel stack">
          <h2 className="panel-title">Start a session</h2>
          <div className="field"><label htmlFor="pl">Language</label><select id="pl" className="select" value={lang} onChange={(e) => setLang(e.target.value)}>{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select></div>
          <div><button className="btn" onClick={create}>Create room</button></div>
          <p className="hint">You get a 6-character code to share with your partner.</p>
        </section>
        <section className="panel stack">
          <h2 className="panel-title">Join with a code</h2>
          <form className="stack" onSubmit={join}>
            <div className="field"><label htmlFor="rc">Room code</label><input id="rc" className="input code-input" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={6} placeholder="ABC123" /></div>
            <div><button className="btn" disabled={code.length !== 6}>Join room</button></div>
          </form>
        </section>
      </div>
      <h2 className="section-h mt-6">My open rooms</h2>
      <ul className="rows panel" role="list" style={{ padding: '0 1rem' }}>
        {(rooms.data || []).map((r) => <li key={r.code}><Link className="row-link" to={`/pair/${r.code}`}><b className="mono">{r.code}</b><span className="grow muted">{r.language} with {r.participants.join(' and ')}</span></Link></li>)}
        {rooms.data?.length === 0 && <li className="muted">No open rooms.</li>}
      </ul>
    </AppLayout>
  );
}

export function PairRoom() {
  const { code } = useParams();
  const { toast } = useNotify();
  const ws = useRef(null);
  const [st, setSt] = useState(null);
  const [text, setText] = useState('');
  const [chat, setChat] = useState([]);
  const [msg, setMsg] = useState('');
  const [out, setOut] = useState(null);
  const [status, setStatus] = useState('connecting');
  const [request, setRequest] = useState(null);
  const lastSent = useRef(0);
  const timer = useRef(null);
  const logRef = useRef(null);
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
  useEffect(() => { if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight; }, [chat]);

  const isDriver = st && st.driver === st.me;
  const other = st?.participants.find((p) => p.id !== st.me);
  const driverName = st?.participants.find((p) => p.id === st.driver)?.username || 'Your partner';
  const onChange = (v) => {
    setText(v); clearTimeout(timer.current);
    const wait = Math.max(0, 120 - (Date.now() - lastSent.current));
    timer.current = setTimeout(() => { lastSent.current = Date.now(); send({ type: 'code', code: v }); }, wait);
  };
  const submitChat = (e) => { e.preventDefault(); if (msg.trim()) { send({ type: 'chat', text: msg }); setMsg(''); } };
  const back = { to: '/pair', label: 'Pair programming' };

  if (['denied', 'unauthorized'].includes(status)) {
    return <AppLayout title="Pair programming" back={back}><p className="error-text">{status === 'denied' ? 'This room is full, closed or does not exist.' : 'Please log in again.'}</p><Link className="btn mt-4" to="/pair">Back to the lobby</Link></AppLayout>;
  }
  return (
    <AppLayout
      title={`Room ${code}`} subtitle={other ? `Pairing with ${other.username}` : 'Waiting for your partner. Share this code with them.'} width="wide" back={back} documentTitle={`Room ${code}`}
      actions={<span className={`badge ${status === 'connected' ? 'badge-ok' : 'badge-warn'}`}>{status}</span>}
    >
      {st && (
        <>
          <div className="cluster">
            <span className="badge badge-accent">{isDriver ? 'You are the driver' : `${driverName} is driving`}</span>
            <select className="select lang-select" value={st.language} disabled={!isDriver} onChange={(e) => send({ type: 'language', language: e.target.value })} aria-label="Language">{LANGUAGES.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}</select>
            <button className="btn" onClick={() => send({ type: 'run' })}><LuPlay aria-hidden="true" />Run for both</button>
            {!isDriver && <button className="btn btn-secondary" onClick={() => { send({ type: 'request_control' }); toast('Control requested'); }}><LuHand aria-hidden="true" />Request control</button>}
            {isDriver && other && <button className="btn btn-secondary" onClick={() => send({ type: 'pass_control', to: other.id })}><LuArrowLeftRight aria-hidden="true" />Pass control to {other.username}</button>}
          </div>
          {st.exercise && <p className="muted mt-4">Task: {st.exercise.name}</p>}
          {request && isDriver && <div className="callout callout-warn mt-4 cluster">{request.username} wants to drive. <button className="btn btn-sm" onClick={() => send({ type: 'pass_control', to: request.from })}>Hand over</button></div>}
          <div className="split mt-4">
            <div className="grow stack">
              <CodeEditor value={text} onChange={onChange} language={st.language} readOnly={!isDriver} minHeight={320} onRun={() => send({ type: 'run' })} />
              <OutputPanel result={out} />
            </div>
            <aside className="panel pair-chat" aria-label="Chat">
              <h2 className="panel-title">Chat</h2>
              <div className="cm-chat-log pair-log" ref={logRef}>{chat.map((c, i) => <div key={i} className={`cm-msg ${c.user_id === st.me ? 'cm-msg-user' : 'cm-msg-assistant'}`}><small>{c.user}</small><p>{c.text}</p></div>)}</div>
              <form className="cluster mt-4" style={{ flexWrap: 'nowrap' }} onSubmit={submitChat}><input className="input grow" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} placeholder="Message" aria-label="Chat message" /><button className="btn icon-send" aria-label="Send message"><LuSend aria-hidden="true" /></button></form>
            </aside>
          </div>
        </>
      )}
      {!st && status === 'connecting' && <p>Connecting…</p>}
      {status === 'disconnected' && <p className="error-text">Connection lost. <button className="btn btn-secondary" onClick={() => window.location.reload()}>Reconnect</button></p>}
    </AppLayout>
  );
}
