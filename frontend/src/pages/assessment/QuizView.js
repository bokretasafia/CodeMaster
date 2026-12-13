import React, { useState } from 'react';
import { assessment } from '../../api';
import { errorMessage } from '../../api/client';
import AppLayout from '../../components/layout/AppLayout';
import { useAuth } from '../../context/AuthContext';
import { useNotify } from '../../context/NotifyContext';
import ProgressRing from '../../components/ui/ProgressRing';

/** Placement / chapter quiz: one panel per question, live progress, a reviewed result at the end. */
export default function QuizView({ quiz, title, subtitle, onDone, doneLabel = 'Continue', back, crumbs }) {
  const { reward, toast } = useNotify();
  const { reload } = useAuth();
  const [answers, setAnswers] = useState(() => quiz.questions.map(() => null));
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (i, v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)));
  const answered = answers.filter((a) => a !== null && a !== '').length;

  const submit = async () => {
    setBusy(true);
    try { const r = await assessment.submit(quiz.id, answers); setResult(r); reward(r); reload(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  return (
    <AppLayout title={title} subtitle={result ? undefined : subtitle} back={back} crumbs={crumbs} width="narrow" documentTitle={title}>
      {result ? (
        <div className="stack" style={{ '--gap': '1.25rem' }}>
          <section className="panel quiz-result" aria-live="polite">
            <ProgressRing value={result.score} size="6rem" stroke={5} label={`Score ${result.score}%`} />
            <div className="grow">
              <h2>{result.level} level <span className="faint">({result.correct} of {result.total} correct)</span></h2>
              <p className="muted">{result.message || (result.recommended_chapter_title ? `We recommend starting with “${result.recommended_chapter_title}”.` : 'Your profile level has been updated.')}</p>
              {result.xp_gained > 0 && <p className="xp-line">+{result.xp_gained} XP</p>}
            </div>
          </section>
          {result.review.map((r, i) => (
            <section key={i} className={`panel review ${r.correct ? 'is-right' : 'is-wrong'}`}>
              <div className="cluster"><span className={`badge ${r.correct ? 'badge-ok' : 'badge-bad'}`}>{r.correct ? 'Correct' : 'Incorrect'}</span><span className="faint">Question {i + 1}</span></div>
              <h3 className="mt-4">{r.question.replace(/\*\*/g, '')}</h3>
              {r.options && <p>Your answer: <b>{r.chosen != null ? r.options[r.chosen] : 'none'}</b>{!r.correct && <>. Correct answer: <b>{r.options[r.correct_index]}</b></>}</p>}
              {r.explanation && <p className="muted">{r.explanation}</p>}
            </section>
          ))}
          <div><button className="btn btn-lg" onClick={() => onDone(result)}>{doneLabel}</button></div>
        </div>
      ) : (
        <>
          <div className="quiz-progress" role="status"><span>{answered} of {answers.length} answered</span><div className="meter"><span style={{ width: `${(100 * answered) / answers.length}%` }} /></div></div>
          <div className="stack" style={{ '--gap': '1.25rem' }}>
            {quiz.questions.map((q, i) => (
              <fieldset key={q.index} className="panel quiz-q">
                <legend className="sr-only">Question {i + 1}</legend>
                <div className="cluster"><span className="faint">Question {i + 1} of {answers.length}</span><span className="badge">{q.level}</span></div>
                <h2 className="quiz-text">{q.question.replace(/\*\*/g, '')}</h2>
                {q.code && <pre className="quiz-code" tabIndex={0}><code>{q.code}</code></pre>}
                {q.kind === 'text' ? (
                  <textarea className="textarea" placeholder="Type your answer here" rows={4} value={answers[i] || ''} onChange={(e) => set(i, e.target.value)} aria-label={`Answer to question ${i + 1}`} />
                ) : (
                  <div className="options" role="radiogroup" aria-label={`Options for question ${i + 1}`}>
                    {q.options.map((o, k) => (
                      <label key={k} className={`option ${answers[i] === k ? 'option-on' : ''}`} htmlFor={`q${i}-opt${k}`}>
                        <input type="radio" id={`q${i}-opt${k}`} name={`question-${i}`} checked={answers[i] === k} onChange={() => set(i, k)} /><span>{o}</span>
                      </label>
                    ))}
                  </div>
                )}
              </fieldset>
            ))}
          </div>
          <div className="quiz-submit">
            <button className="btn btn-lg" onClick={submit} disabled={busy}>{busy ? 'Grading…' : 'Submit quiz'}</button>
            <span className="muted">Unanswered questions count as wrong.</span>
          </div>
        </>
      )}
    </AppLayout>
  );
}
