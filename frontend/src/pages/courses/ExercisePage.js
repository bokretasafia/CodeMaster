import React, { useEffect, useMemo, useRef, useState } from 'react';
import { LuArrowRight, LuBot, LuLightbulb, LuPlay } from 'react-icons/lu';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { courses as coursesApi, exercises as api } from '../../api';
import { errorMessage } from '../../api/client';
import ChatPanel from '../../components/chat/ChatPanel';
import OutputPanel from '../../components/editor/OutputPanel';
import AnswerInput, { CodeListing, initialAnswer, isAnswered } from '../../components/exercises/AnswerInputs';
import FeedbackPanel from '../../components/exercises/FeedbackPanel';
import AppLayout from '../../components/layout/AppLayout';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import StarRating from '../../components/ui/StarRating';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';

const CODE_TYPES = ['complete_code', 'write_code', 'spot_error'];

export default function ExercisePage() {
  const { courseId, chapterId, exerciseId } = useParams();
  const navigate = useNavigate();
  const { reward, toast } = useNotify();
  const { user } = useAuth();
  const { data: ex, loading, error, reload } = useAsync(() => api.detail(exerciseId), [exerciseId]);
  const list = useAsync(() => (courseId ? coursesApi.exercises(chapterId) : Promise.resolve(null)), [chapterId, courseId]);
  const [answer, setAnswer] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [tests, setTests] = useState(null);
  const [hint, setHint] = useState({ n: 0, text: '' });
  const [showChat, setShowChat] = useState(false);
  const started = useRef(Date.now());
  const answerRef = useRef({});

  useEffect(() => {
    if (ex) { const a = initialAnswer(ex); setAnswer(a); answerRef.current = a; setResult(null); setTests(null); setHint({ n: 0, text: '' }); setShowChat(false); started.current = Date.now(); }
  }, [ex]);
  const update = (a) => { setAnswer(a); answerRef.current = a; };

  const nav = useMemo(() => {
    const items = list.data?.exercises || [];
    const i = items.findIndex((e) => String(e.id) === String(exerciseId));
    const after = items.slice(i + 1).concat(items.slice(0, Math.max(i, 0)));
    const next = after.find((e) => !e.completed) || after[0];
    return { pos: i + 1, total: items.length, next: next && next.id !== Number(exerciseId) ? next : null };
  }, [list.data, exerciseId]);

  const runTests = async () => {
    setBusy(true);
    try { setTests(await api.test(exerciseId, answerRef.current.code || '')); } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };
  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.submit(exerciseId, answerRef.current, { seconds_spent: Math.round((Date.now() - started.current) / 1000), use_ai: user?.preferences?.ai_hints !== false });
      setResult(r); reward(r); list.reload();
      setTimeout(() => document.querySelector('.feedback')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
    } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  const nextHint = async () => {
    try { const r = await api.hint(exerciseId, Math.min(hint.n + 1, ex.hint_count || 1)); setHint({ n: r.n, text: r.hint }); } catch (e) { toast(errorMessage(e), 'error'); }
  };
  const base = courseId ? `/courses/${courseId}/${chapterId}/exercises` : '/challenges';

  return (
    <AppLayout
      headless width="wide" back={{ to: base, label: courseId ? 'the exercises' : 'challenges' }} documentTitle={ex?.name}
      crumbs={courseId ? [{ label: 'Courses', to: '/courses' }, { label: ex?.course?.name || 'Course', to: `/courses/${courseId}` }, { label: ex?.chapter_title || 'Chapter', to: `/courses/${courseId}/${chapterId}` }, { label: 'Exercises', to: base }, { label: ex?.name || 'Exercise' }] : [{ label: 'Challenges', to: '/challenges' }, { label: ex?.name || 'Challenge' }]}
    >
      <PageState loading={loading} error={error} onRetry={reload} label="Loading exercise…" />
      {ex && (
        <>
          <header className="exercise-head">
            <div>
              <h1>{ex.name}</h1>
              <div className="cluster mt-4">
                <span className="badge badge-accent">{ex.type_label}</span>
                <StarRating value={ex.difficulty} />
                {ex.best_score != null && <span className={`badge ${ex.best_score >= 60 ? 'badge-ok' : 'badge-warn'}`}>Best {ex.best_score}%</span>}
                {!ex.verified && <span className="badge badge-warn" title="The reference solution could not be executed on this server">Unverified</span>}
                {nav.total > 0 && <span className="faint">Exercise {nav.pos} of {nav.total}</span>}
              </div>
            </div>
          </header>

          <div className="exercise-layout">
            <section className="panel exercise-problem" aria-label="Problem">
              <Markdown content={ex.description} />
              {ex.type === 'mcq' && <Markdown content={`**${ex.payload.question}**`} />}
              {ex.type === 'true_false' && <Markdown content={`**${ex.payload.statement}**`} />}
              {['predict_output', 'explain_code'].includes(ex.type) && <CodeListing code={ex.payload.code} language={ex.payload.language} />}
              {CODE_TYPES.includes(ex.type) && ex.payload.visible_tests.length > 0 && (
                <details open className="mt-4"><summary>Examples ({ex.payload.visible_tests.length} visible, {ex.payload.hidden_tests} hidden)</summary>
                  {ex.payload.visible_tests.map((t, i) => (<div key={i} className="example mt-4"><div>Input: <code>{t.input ? t.input.replace(/\n/g, '\\n') : '(none)'}</code></div><div>Output: <code>{t.expected.replace(/\n/g, '\\n')}</code></div></div>))}
                </details>
              )}
            </section>

            <div className="stack exercise-work">
              <AnswerInput exercise={ex} value={answer} onChange={update} onRun={CODE_TYPES.includes(ex.type) ? runTests : undefined} />
              {CODE_TYPES.includes(ex.type) && tests && (
                tests.unavailable ? <div className="callout callout-warn">{tests.message}</div>
                  : tests.compile_error ? <OutputPanel result={{ compile_error: true, stderr: tests.compile_error, exit_code: 1, time_ms: 0 }} />
                    : (
                      <div className="panel"><h4>Visible tests: {tests.passed} of {tests.total}</h4>
                        <div className="test-list mt-4">{tests.results.map((t, i) => <div key={i} className={`test ${t.passed ? 'test-ok' : 'test-bad'}`}><span>{t.passed ? 'Passed' : 'Failed'}: test {i + 1}</span>{!t.passed && <div className="test-detail">Expected <code>{t.expected.replace(/\n/g, '\\n')}</code>, got <code>{(t.actual || '(nothing)').replace(/\n/g, '\\n')}</code>{t.error && <pre className="cm-output-pre cm-output-err">{t.error}</pre>}</div>}</div>)}</div>
                      </div>
                    )
              )}
              <div className="cluster">
                <button className="btn btn-lg" onClick={submit} disabled={busy || !isAnswered(ex, answer)}>{busy ? 'Checking…' : 'Submit answer'}</button>
                {CODE_TYPES.includes(ex.type) && <button className="btn btn-secondary" onClick={runTests} disabled={busy}><LuPlay aria-hidden="true" />Run visible tests</button>}
                <button className="btn btn-quiet" onClick={nextHint} disabled={hint.n >= (ex.hint_count || 1) && hint.n > 0}><LuLightbulb aria-hidden="true" />Hint</button>
                <button className="btn btn-quiet" onClick={() => setShowChat(!showChat)} aria-expanded={showChat}><LuBot aria-hidden="true" />Ask the AI</button>
              </div>
              {hint.text && <div className="hint-box"><b>Hint {hint.n}</b><p>{hint.text}</p></div>}
              <FeedbackPanel result={result} />
              {result?.passed && (
                <div className="panel next-steps">
                  <h2>Nice work. Keep going.</h2>
                  <div className="cluster">
                    {nav.next && <Link className="btn btn-lg" to={`/courses/${courseId}/${chapterId}/exercises/${nav.next.id}`}>Next exercise<LuArrowRight aria-hidden="true" /></Link>}
                    {!nav.next && courseId && <Link className="btn btn-lg" to={`/courses/${courseId}/${chapterId}/quiz`}>Take the chapter quiz</Link>}
                    <button className="btn btn-secondary" onClick={() => navigate(base)}>{courseId ? 'All exercises' : 'Back to challenges'}</button>
                  </div>
                </div>
              )}
              {showChat && <ChatPanel exerciseId={ex.id} chapterId={Number(chapterId)} language={ex.payload.language} getCode={() => answerRef.current.code} height="clamp(24rem, 55vh, 30rem)" greeting="Stuck? Ask for a hint. I will not give away the full solution unless you ask." suggestions={['Give me a hint', 'Why does my code fail?']} />}
            </div>
          </div>
        </>
      )}
    </AppLayout>
  );
}
