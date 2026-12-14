import React, { useRef, useState } from 'react';
import { LuArrowLeft, LuArrowRight, LuCheck, LuCircleCheck, LuPlay } from 'react-icons/lu';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { courses as api, sandbox } from '../../api';
import { errorMessage } from '../../api/client';
import ChatPanel from '../../components/chat/ChatPanel';
import CodeEditor from '../../components/editor/CodeEditor';
import OutputPanel from '../../components/editor/OutputPanel';
import AppLayout from '../../components/layout/AppLayout';
import ChapterJourney from '../../components/ui/ChapterJourney';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import { STARTERS } from '../../utils/format';
import { recommendNext } from '../../utils/flow';

/** After the lesson: say what to do next, whether or not the lesson was marked as done. */
function NextSteps({ ch, courseId, chapterId, done }) {
  const { primary, others } = recommendNext(ch, courseId, chapterId);
  const PrimaryIcon = primary.icon;
  return (
    <section className="panel next-steps" aria-labelledby="next-title">
      <div className="next-head">
        {done && <LuCircleCheck className="next-ok" aria-hidden="true" />}
        <div><h2 id="next-title">{done ? 'Lesson complete. What next?' : 'Finished reading?'}</h2><p className="muted">{done ? 'Practice is where it sticks. Here is the best next step.' : 'Mark the lesson as done, or jump straight to practice.'}</p></div>
      </div>
      <Link className="btn btn-lg btn-block next-primary" to={primary.to}><PrimaryIcon aria-hidden="true" />{primary.label}<span className="next-hint">{primary.hint}</span></Link>
      <ul className="next-others" role="list">
        {others.map((o) => { const Icon = o.icon; return <li key={o.key}><Link className="row-link" to={o.to}><Icon aria-hidden="true" /><span className="grow"><b>{o.label}</b><br /><span className="faint">{o.hint}</span></span></Link></li>; })}
      </ul>
    </section>
  );
}

export default function Lecture() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const { reward, toast } = useNotify();
  const { data: lec, loading, error, reload, setData } = useAsync(() => api.lecture(chapterId), [chapterId]);
  const { data: ch, setData: setCh } = useAsync(() => api.chapter(chapterId), [chapterId]);
  const [tab, setTab] = useState('chat');
  const lang = ch?.course.language || 'python';
  const [code, setCode] = useState(null);
  const [out, setOut] = useState(null);
  const [running, setRunning] = useState(false);
  const [marking, setMarking] = useState(false);
  const codeRef = useRef('');
  codeRef.current = code ?? STARTERS[lang];

  const run = async () => {
    setRunning(true);
    try { setOut(await sandbox.run(lang, codeRef.current)); } catch (e) { toast(errorMessage(e), 'error'); } finally { setRunning(false); }
  };
  const complete = async () => {
    setMarking(true);
    try {
      const r = await api.completeLecture(chapterId);
      reward(r); setData({ ...lec, lecture_done: true });
      if (ch) setCh({ ...ch, progress: { ...ch.progress, ...r.progress, lecture_done: true } });
      toast('Lesson marked as done');
      setTimeout(() => document.getElementById('next-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    } catch (e) { toast(errorMessage(e), 'error'); } finally { setMarking(false); }
  };

  return (
    <AppLayout
      headless width="wide" back={{ to: `/courses/${courseId}/${chapterId}`, label: ch?.title }} documentTitle={lec?.title}
      crumbs={[{ label: 'Courses', to: '/courses' }, { label: ch?.course.name || 'Course', to: `/courses/${courseId}` }, { label: ch?.title || 'Chapter', to: `/courses/${courseId}/${chapterId}` }, { label: 'Lecture' }]}
    >
      <ChapterJourney chapter={ch} courseId={courseId} chapterId={chapterId} current="learn" />
      <PageState loading={loading} error={error} onRetry={reload} label="Preparing your lesson…" />
      {lec && ch && (
        <div className="lecture-layout">
          <div className="lecture-main">
            <article className="panel lecture-article">
              <div className="cluster lecture-meta">
                <span className="badge badge-accent">Level: {lec.level}</span>
                {lec.english === 'simple' && <span className="badge">Simple English</span>}
                {lec.source === 'template' && <span className="badge badge-warn" title="Add a Gemini API key for richer AI-written lectures">Built-in lesson</span>}
              </div>
              <Markdown content={lec.markdown} />
            </article>

            {!lec.lecture_done && (
              <div className="done-bar">
                <button className="btn btn-lg" onClick={complete} disabled={marking}><LuCheck aria-hidden="true" />{marking ? 'Saving…' : 'Mark as done'}</button>
                <span className="muted">Marking it done adds XP and unlocks your suggested next step.</span>
              </div>
            )}
            <NextSteps ch={ch} courseId={courseId} chapterId={chapterId} done={lec.lecture_done} />

            <nav className="cluster cluster-between mt-5" aria-label="Chapter navigation">
              {ch.prev_id ? <button className="btn btn-secondary" onClick={() => navigate(`/courses/${courseId}/${ch.prev_id}/content`)}><LuArrowLeft aria-hidden="true" />Previous lecture</button> : <span />}
              {ch.next_id && <button className="btn btn-secondary" onClick={() => navigate(`/courses/${courseId}/${ch.next_id}/content`)}>Next lecture<LuArrowRight aria-hidden="true" /></button>}
            </nav>
          </div>

          <aside className="lecture-side" aria-label="Learning tools">
            <div className="panel">
              <div className="tabs" role="tablist">
                <button className="tab" role="tab" aria-selected={tab === 'chat'} onClick={() => setTab('chat')}>Ask the AI</button>
                <button className="tab" role="tab" aria-selected={tab === 'try'} onClick={() => setTab('try')}>Try the code</button>
              </div>
              {tab === 'chat' ? (
                <ChatPanel chapterId={Number(chapterId)} language={lang} height="clamp(24rem, 54vh, 34rem)" suggestions={['Explain this chapter simply', 'Give me a short quiz', 'What are common mistakes?']} />
              ) : (
                <div className="stack">
                  <CodeEditor value={codeRef.current} onChange={setCode} language={lang} minHeight={200} onRun={run} />
                  <div><button className="btn" onClick={run} disabled={running}><LuPlay aria-hidden="true" />Run</button></div>
                  <OutputPanel result={out} running={running} />
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </AppLayout>
  );
}
