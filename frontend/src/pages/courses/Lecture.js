import React, { useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { courses as api, sandbox } from '../../api';
import { errorMessage } from '../../api/client';
import ChatPanel from '../../components/chat/ChatPanel';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import NavBar from '../../components/layout/Navbar';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { STARTERS } from '../../utils/format';

export default function Lecture() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const { reward, toast } = useNotify();
  const { data: lec, loading, error, reload, setData } = useAsync(() => api.lecture(chapterId), [chapterId]);
  const { data: ch } = useAsync(() => api.chapter(chapterId), [chapterId]);
  const [tab, setTab] = useState('chat');
  const lang = ch?.course.language || 'python';
  const [code, setCode] = useState(null);
  const [out, setOut] = useState(null);
  const [running, setRunning] = useState(false);
  const codeRef = useRef('');
  codeRef.current = code ?? STARTERS[lang];
  useDocumentTitle(lec?.title || 'Lecture');

  const run = async () => {
    setRunning(true);
    try { setOut(await sandbox.run(lang, codeRef.current)); } catch (e) { toast(errorMessage(e), 'error'); } finally { setRunning(false); }
  };
  const complete = async () => {
    try { const r = await api.completeLecture(chapterId); reward(r); setData({ ...lec, lecture_done: true }); toast('Lecture marked as completed ✔'); }
    catch (e) { toast(errorMessage(e), 'error'); }
  };

  return (
    <div className="lecture-content-page">
      <NavBar />
      <div className="lecture-container">
        <h1>{lec?.title || ch?.title}</h1>
        <PageState loading={loading} error={error} onRetry={reload} dark label="Loading lecture…" />
        {lec && (
          <>
            <div className="cm-lecture-meta">
              <span className="cm-badge">Level: {lec.level}</span>
              {lec.english === 'simple' && <span className="cm-badge">Simple English</span>}
              {lec.source === 'template' && <span className="cm-badge cm-badge-warn" title="Connect a Gemini API key to get richer AI-written lectures">built-in lesson</span>}
            </div>
            <div className="content-box"><Markdown content={lec.markdown} /></div>
            <div className="cm-lecture-actions">
              <button className="cm-btn" onClick={complete} disabled={lec.lecture_done}>{lec.lecture_done ? '✔ Completed' : 'Mark as completed'}</button>
              <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/courses/${courseId}/${chapterId}/exercises`)}>Go to exercises →</button>
              {ch?.next_id && <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/courses/${courseId}/${ch.next_id}/content`)}>Next chapter →</button>}
            </div>
            <div className="cm-card cm-lecture-tools">
              <div className="cm-tabs" role="tablist">
                <button role="tab" aria-selected={tab === 'chat'} className={tab === 'chat' ? 'on' : ''} onClick={() => setTab('chat')}>🤖 Ask the AI</button>
                <button role="tab" aria-selected={tab === 'try'} className={tab === 'try' ? 'on' : ''} onClick={() => setTab('try')}>💻 Try the code</button>
              </div>
              {tab === 'chat' ? (
                <ChatPanel chapterId={Number(chapterId)} language={lang} height={420}
                  suggestions={['Explain this chapter in simple words', 'Give me a short quiz', 'What are common mistakes here?']} />
              ) : (
                <div>
                  <CodeEditor value={codeRef.current} onChange={setCode} language={lang} minHeight={180} onRun={run} />
                  <div className="cm-actions"><button className="cm-btn" onClick={run} disabled={running}>▶ Run</button></div>
                  <OutputPanel result={out} running={running} />
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
