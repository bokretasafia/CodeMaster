import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { exercises as api } from '../../api';
import { errorMessage } from '../../api/client';
import ChatPanel from '../../components/chat/ChatPanel';
import OutputPanel from '../../components/editor/OutputPanel';
import AnswerInput, { CodeListing, initialAnswer, isAnswered } from '../../components/exercises/AnswerInputs';
import FeedbackPanel from '../../components/exercises/FeedbackPanel';
import Navbar from '../../components/layout/Navbar';
import Markdown from '../../components/ui/Markdown';
import { PageState } from '../../components/ui/PageState';
import StarRating from '../../components/ui/StarRating';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import useAsync from '../../hooks/useAsync';
import useDocumentTitle from '../../hooks/useDocumentTitle';

const CODE_TYPES = ['complete_code', 'write_code', 'spot_error'];

export default function ExercisePage() {
  const { courseId, chapterId, exerciseId } = useParams();
  const navigate = useNavigate();
  const { reward, toast } = useNotify();
  const { user } = useAuth();
  const { data: ex, loading, error, reload } = useAsync(() => api.detail(exerciseId), [exerciseId]);
  const [answer, setAnswer] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [tests, setTests] = useState(null);
  const [hint, setHint] = useState({ n: 0, text: '' });
  const [showChat, setShowChat] = useState(false);
  const started = useRef(Date.now());
  const answerRef = useRef({});
  useDocumentTitle(ex?.name || 'Exercise');

  useEffect(() => {
    if (ex) { const a = initialAnswer(ex); setAnswer(a); answerRef.current = a; setResult(null); setTests(null); setHint({ n: 0, text: '' }); started.current = Date.now(); }
  }, [ex]);
  const update = (a) => { setAnswer(a); answerRef.current = a; };

  const runTests = async () => {
    setBusy(true);
    try { setTests(await api.test(exerciseId, answerRef.current.code || '')); } catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };
  const submit = async () => {
    setBusy(true);
    try {
      const r = await api.submit(exerciseId, answerRef.current, { seconds_spent: Math.round((Date.now() - started.current) / 1000), use_ai: user?.preferences?.ai_hints !== false });
      setResult(r); reward(r);
      setTimeout(() => document.querySelector('.feedback')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
    } catch (e) { toast(errorMessage(e), 'error', 6000); } finally { setBusy(false); }
  };
  const nextHint = async () => {
    try { const r = await api.hint(exerciseId, Math.min(hint.n + 1, ex.hint_count || 1)); setHint({ n: r.n, text: r.hint }); } catch (e) { toast(errorMessage(e), 'error'); }
  };

  return (
    <div>
      <Navbar />
      <PageState loading={loading} error={error} onRetry={reload} dark label="Loading exercise…" />
      {ex && (
        <div className="exercise-container">
          <div className="exercise-header">
            <div>
              <h2>{ex.name}</h2>
              <div className="exercise-meta">
                <span className="exercise-type">{ex.type_label}</span>
                <StarRating value={ex.difficulty} />
                {ex.best_score != null && <span className={`exercise-score ${ex.best_score >= 60 ? '' : 'incorrect'}`}>Best: {ex.best_score}%</span>}
                {!ex.verified && <span className="cm-badge cm-badge-warn" title="The reference solution could not be executed on this server">unverified</span>}
              </div>
            </div>
          </div>
          <div className="exercise-content">
            <div className="exercise_description"><Markdown content={ex.description} /></div>
            {ex.type === 'mcq' && <div className="exercise_description"><Markdown content={ex.payload.question} /></div>}
            {ex.type === 'true_false' && <div className="exercise_description"><Markdown content={`**${ex.payload.statement}**`} /></div>}
            {['predict_output', 'explain_code'].includes(ex.type) && <CodeListing code={ex.payload.code} language={ex.payload.language} />}
            {CODE_TYPES.includes(ex.type) && ex.payload.visible_tests.length > 0 && (
              <details className="cm-card cm-examples" open><summary>Examples ({ex.payload.visible_tests.length} visible, {ex.payload.hidden_tests} hidden)</summary>
                {ex.payload.visible_tests.map((t, i) => (<div key={i} className="cm-example"><div>Input: <code>{t.input ? t.input.replace(/\n/g, ' ⏎ ') : '(none)'}</code></div><div>Output: <code>{t.expected.replace(/\n/g, ' ⏎ ')}</code></div></div>))}
              </details>
            )}
          </div>
          <AnswerInput exercise={ex} value={answer} onChange={update} onRun={CODE_TYPES.includes(ex.type) ? runTests : undefined} />
          {CODE_TYPES.includes(ex.type) && tests && (
            tests.unavailable ? <div className="cm-note">{tests.message}</div> : tests.compile_error ? <OutputPanel result={{ compile_error: true, stderr: tests.compile_error, exit_code: 1, time_ms: 0 }} /> : (
              <div className="cm-tests cm-tests-light"><h4>Visible tests: {tests.passed}/{tests.total}</h4>
                {tests.results.map((t, i) => <div key={i} className={`cm-test ${t.passed ? 'cm-test-ok' : 'cm-test-bad'}`}>{t.passed ? '✔' : '✘'} Test {i + 1}{!t.passed && <div className="cm-test-detail">Expected <code>{t.expected.replace(/\n/g, ' ⏎ ')}</code>, got <code>{(t.actual || '(nothing)').replace(/\n/g, ' ⏎ ')}</code>{t.error && <pre className="cm-output-pre cm-output-err">{t.error}</pre>}</div>}</div>)}
              </div>)
          )}
          <div className="cm-actions">
            {CODE_TYPES.includes(ex.type) && <button className="cm-btn cm-btn-ghost-light" onClick={runTests} disabled={busy}>▶ Run visible tests</button>}
            <button className="submit-btn" onClick={submit} disabled={busy || !isAnswered(ex, answer)}>{busy ? 'Checking…' : 'Submit'}</button>
            <button className="cm-btn cm-btn-ghost-light" onClick={nextHint} disabled={hint.n >= (ex.hint_count || 1) && hint.n > 0}>💡 Hint</button>
            <button className="cm-btn cm-btn-ghost-light" onClick={() => setShowChat(!showChat)}>🤖 Ask the AI</button>
          </div>
          {hint.text && <div className="hints-section cm-hint-box"><h4>Hint {hint.n}</h4><p>{hint.text}</p></div>}
          <FeedbackPanel result={result} />
          {showChat && <div className="cm-card"><ChatPanel exerciseId={ex.id} chapterId={Number(chapterId)} language={ex.payload.language} getCode={() => answerRef.current.code} height={380} greeting="Stuck? Ask for a hint — I won't give away the full solution unless you ask." suggestions={['Give me a hint', 'Why does my code fail?']} /></div>}
          <div className="cm-actions">
            <button className="cm-btn cm-btn-ghost-light" onClick={() => navigate(courseId ? `/courses/${courseId}/${chapterId}/exercises` : '/challenges')}>← {courseId ? 'All exercises' : 'Back to challenges'}</button>
          </div>
        </div>
      )}
    </div>
  );
}
