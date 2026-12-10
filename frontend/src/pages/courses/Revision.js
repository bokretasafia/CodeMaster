import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { courses as api, sandbox } from '../../api';
import ChatPanel from '../../components/chat/ChatPanel';
import OutputPanel from '../../components/editor/OutputPanel';
import Navbar from '../../components/layout/Navbar';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { EXERCISE_TYPES } from '../../utils/format';

/** Module detail: revision section (cheat sheet, key concepts, snippets, related links) + LLM chat section. */
export default function Revision() {
  const { courseId, chapterId } = useParams();
  const navigate = useNavigate();
  const { data: r, loading, error, reload } = useAsync(() => api.revision(chapterId), [chapterId]);
  const { data: ch } = useAsync(() => api.chapter(chapterId), [chapterId]);
  const [outs, setOuts] = useState({});
  useDocumentTitle(r ? `Revision · ${r.chapter.title}` : 'Revision');

  const run = async (i, s) => {
    setOuts((o) => ({ ...o, [i]: { running: true } }));
    try { const result = await sandbox.run(s.language, s.code); setOuts((o) => ({ ...o, [i]: { result } })); }
    catch { setOuts((o) => ({ ...o, [i]: { result: { stderr: 'Could not run the snippet.', exit_code: 1 } } })); }
  };

  return (
    <div className="lecture-content-page">
      <Navbar />
      <div className="lecture-container">
        <h1>Revision: {r?.chapter.title || ch?.title}</h1>
        <PageState loading={loading} error={error} onRetry={reload} dark label="Preparing your notes…" />
        {r && (
          <>
            <div className="content-box"><Markdown content={r.summary_md} /></div>
            <h2 className="cm-section-dark">Key concepts</h2>
            <div className="cm-concepts">
              {r.key_concepts.map((k) => <div key={k.term} className="cm-card"><b>{k.term}</b><p>{k.definition}</p></div>)}
            </div>
            {r.snippets.length > 0 && <h2 className="cm-section-dark">Code snippets</h2>}
            {r.snippets.map((s, i) => (
              <div key={i} className="cm-card">
                <b>{s.title}</b>
                <Markdown content={'```' + s.language + '\n' + s.code + '\n```'} />
                <button className="cm-btn" onClick={() => run(i, s)}>▶ Run</button>
                {outs[i] && <OutputPanel result={outs[i].result} running={outs[i].running} />}
              </div>
            ))}
            <h2 className="cm-section-dark">Practise next</h2>
            <div className="cm-card">
              <ul className="cm-links">
                {r.related.exercises.map((e) => (
                  <li key={e.id}><a href={`/courses/${courseId}/${chapterId}/exercises/${e.id}`} onClick={(ev) => { ev.preventDefault(); navigate(`/courses/${courseId}/${chapterId}/exercises/${e.id}`); }}>
                    {e.name}</a> <span className="cm-muted">({EXERCISE_TYPES[e.type]}{e.best_score != null ? ` · best ${e.best_score}%` : ' · not tried'})</span></li>
                ))}
                <li><a href={`/courses/${courseId}/${chapterId}/quiz`} onClick={(ev) => { ev.preventDefault(); navigate(`/courses/${courseId}/${chapterId}/quiz`); }}>Take the chapter quiz</a></li>
                {r.related.resources.map((a) => <li key={a.slug}>📄 <a href={`/resources/${a.slug}`} onClick={(ev) => { ev.preventDefault(); navigate(`/resources/${a.slug}`); }}>{a.title}</a></li>)}
              </ul>
            </div>
            <h2 className="cm-section-dark">Ask the AI about this module</h2>
            <div className="cm-card">
              <ChatPanel chapterId={Number(chapterId)} language={ch?.course.language} height={420}
                suggestions={['Quiz me on this chapter', 'Explain the hardest idea again', 'Give me a real-world example']} />
            </div>
          </>
        )}
        <div className="cm-lecture-actions">
          <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(`/courses/${courseId}/${chapterId}`)}>← Back to chapter</button>
        </div>
      </div>
    </div>
  );
}
