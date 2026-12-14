import React, { useState } from 'react';
import { LuFileText, LuPlay } from 'react-icons/lu';
import { Link, useParams } from 'react-router-dom';
import { courses as api, sandbox } from '../../api';
import ChatPanel from '../../components/chat/ChatPanel';
import OutputPanel from '../../components/editor/OutputPanel';
import AppLayout from '../../components/layout/AppLayout';
import ChapterJourney from '../../components/ui/ChapterJourney';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import { EXERCISE_TYPES } from '../../utils/format';
import { recommendNext } from '../../utils/flow';

/** Module detail: revision section (cheat sheet, concepts, snippets, related links) + LLM chat section. */
export default function Revision() {
  const { courseId, chapterId } = useParams();
  const { data: r, loading, error, reload } = useAsync(() => api.revision(chapterId), [chapterId]);
  const { data: ch } = useAsync(() => api.chapter(chapterId), [chapterId]);
  const [outs, setOuts] = useState({});

  const run = async (i, s) => {
    setOuts((o) => ({ ...o, [i]: { running: true } }));
    try { const result = await sandbox.run(s.language, s.code); setOuts((o) => ({ ...o, [i]: { result } })); }
    catch { setOuts((o) => ({ ...o, [i]: { result: { stderr: 'Could not run the snippet.', exit_code: 1 } } })); }
  };
  const next = ch ? recommendNext(ch, courseId, chapterId) : null;

  return (
    <AppLayout
      title={`Revision: ${r?.chapter.title || ch?.title || ''}`} subtitle="Your cheat-sheet for this chapter, and an assistant to ask about it."
      back={{ to: `/courses/${courseId}/${chapterId}`, label: ch?.title }} documentTitle="Revision" width="wide"
      crumbs={[{ label: 'Courses', to: '/courses' }, { label: ch?.course.name || 'Course', to: `/courses/${courseId}` }, { label: ch?.title || 'Chapter', to: `/courses/${courseId}/${chapterId}` }, { label: 'Revision' }]}
    >
      <ChapterJourney chapter={ch} courseId={courseId} chapterId={chapterId} current="revise" />
      <PageState loading={loading} error={error} onRetry={reload} label="Preparing your notes…" />
      {r && (
        <div className="revision-layout mt-5">
          <div className="stack" style={{ '--gap': '1.5rem' }}>
            <section className="panel"><Markdown content={r.summary_md} /></section>
            <section><h2 className="section-h">Key concepts</h2>
              <dl className="concepts">{r.key_concepts.map((k) => <div key={k.term} className="concept"><dt>{k.term}</dt><dd className="muted">{k.definition}</dd></div>)}</dl></section>
            {r.snippets.length > 0 && <section><h2 className="section-h">Code snippets</h2>
              <div className="stack">{r.snippets.map((s, i) => (
                <div key={i} className="panel"><b>{s.title}</b><Markdown content={'```' + s.language + '\n' + s.code + '\n```'} />
                  <button className="btn btn-secondary btn-sm" onClick={() => run(i, s)}><LuPlay aria-hidden="true" />Run</button>
                  {outs[i] && <OutputPanel result={outs[i].result} running={outs[i].running} />}</div>))}</div></section>}
            <section><h2 className="section-h">Practise next</h2>
              <div className="panel">
                <ul className="rows" role="list">
                  {r.related.exercises.map((e) => <li key={e.id}><Link className="row-link" to={`/courses/${courseId}/${chapterId}/exercises/${e.id}`}><span className="grow"><b>{e.name}</b><br /><span className="faint">{EXERCISE_TYPES[e.type]}</span></span><span className="badge">{e.best_score != null ? `Best ${e.best_score}%` : 'Not tried'}</span></Link></li>)}
                  <li><Link className="row-link" to={`/courses/${courseId}/${chapterId}/quiz`}><b>Take the chapter quiz</b></Link></li>
                  {r.related.resources.map((a) => <li key={a.slug}><Link className="row-link" to={`/resources/${a.slug}`}><LuFileText aria-hidden="true" /><span className="grow">{a.title}</span></Link></li>)}
                </ul>
              </div>
            </section>
            {next && <div className="cluster"><Link className="btn btn-lg" to={next.primary.to}>{next.primary.label}</Link></div>}
          </div>
          <aside className="revision-chat"><h2 className="section-h">Ask the AI about this module</h2>
            <ChatPanel chapterId={Number(chapterId)} language={ch?.course.language} height="clamp(26rem, 58vh, 34rem)" suggestions={['Quiz me on this chapter', 'Explain the hardest idea again', 'Give me a real-world example']} /></aside>
        </div>
      )}
    </AppLayout>
  );
}
