import React, { useState } from 'react';
import { assessment } from '../../api';
import { errorMessage } from '../../api/client';
import robotBackground from '../../assets/images/image.svg';
import Navbar from '../../components/layout/Navbar';
import { useNotify } from '../../context/NotifyContext';
import { useAuth } from '../../context/AuthContext';

/** Placement / chapter quiz (original quiz markup + result review). */
export default function QuizView({ quiz, title, onDone, doneLabel = 'Continue' }) {
  const { reward, toast } = useNotify();
  const { reload } = useAuth();
  const [answers, setAnswers] = useState(() => quiz.questions.map(() => null));
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (i, v) => setAnswers((a) => a.map((x, j) => (j === i ? v : x)));

  const submit = async () => {
    setBusy(true);
    try { const r = await assessment.submit(quiz.id, answers); setResult(r); reward(r); reload(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    catch (e) { toast(errorMessage(e), 'error'); } finally { setBusy(false); }
  };

  return (
    <div className="quiz-container">
      <div className="robot-background"><img src={robotBackground} alt="" className="robot-image" /></div>
      <div className="quiz-content">
        <Navbar />
        <div className="quiz-header"><h1>{title}</h1></div>
        {result ? (
          <div className="questions-container">
            <div className="question-card cm-result" aria-live="polite">
              <div className="question-number">Result</div>
              <h3 className="question-text">{result.score}% — {result.level} level ({result.correct}/{result.total} correct)</h3>
              <p>{result.message || (result.recommended_chapter_title ? `We recommend starting with “${result.recommended_chapter_title}”.` : 'Your profile level has been updated.')}</p>
              {result.xp_gained > 0 && <p className="cm-xp-line">+{result.xp_gained} XP</p>}
            </div>
            {result.review.map((r, i) => (
              <div key={i} className={`question-card cm-review ${r.correct ? 'cm-ok' : 'cm-bad'}`}>
                <div className="question-number">{r.correct ? '✔ Correct' : '✘ Incorrect'} · Question {i + 1}</div>
                <h3 className="question-text">{r.question}</h3>
                {r.options && <p>Your answer: <b>{r.chosen != null ? r.options[r.chosen] : '—'}</b>{!r.correct && <> · Correct: <b>{r.options[r.correct_index]}</b></>}</p>}
                {r.explanation && <p className="cm-muted-light">{r.explanation}</p>}
              </div>
            ))}
            <div className="submit-container"><button className="submit-btn" onClick={() => onDone(result)}>{doneLabel}</button></div>
          </div>
        ) : (
          <>
            <div className="questions-container">
              {quiz.questions.map((q, i) => (
                <div key={q.index} className="question-card">
                  <div className="question-number">Question {i + 1} · {q.level}</div>
                  <h3 className="question-text">{q.question.replace(/\*\*/g, '')}</h3>
                  {q.code && <pre className="code-snippet"><code>{q.code}</code></pre>}
                  {q.kind === 'text' ? (
                    <textarea className="text-answer" placeholder="Type your answer here..." rows={4} value={answers[i] || ''} onChange={(e) => set(i, e.target.value)} aria-label={`Answer to question ${i + 1}`} />
                  ) : (
                    <div className="options-container" role="radiogroup">
                      {q.options.map((o, k) => (
                        <div key={k} className="option">
                          <input type="radio" id={`q${i}-opt${k}`} name={`question-${i}`} checked={answers[i] === k} onChange={() => set(i, k)} />
                          <label htmlFor={`q${i}-opt${k}`}>{o}</label>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
            <div className="submit-container">
              <button className="submit-btn" onClick={submit} disabled={busy}>{busy ? 'Grading…' : 'Submit Quiz'}</button>
              <p className="cm-muted-light">{answers.filter((a) => a !== null && a !== '').length}/{answers.length} answered — unanswered questions count as wrong.</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
