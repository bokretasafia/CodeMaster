import React from 'react';
import { LuCheck, LuCircleAlert, LuCircleCheck, LuX } from 'react-icons/lu';
import Markdown from '../ui/Markdown';

const oneLine = (t) => (t || '').replace(/\n/g, '\\n');

/** Renders the evaluation returned by POST /exercises/:id/submit/. */
export default function FeedbackPanel({ result }) {
  if (!result) return null;
  const d = result.details || {};
  return (
    <section className={`feedback ${result.passed ? 'correct' : 'incorrect'}`} aria-live="polite" aria-label="Result">
      <h3>{result.passed ? <LuCircleCheck aria-hidden="true" /> : <LuCircleAlert aria-hidden="true" />}{result.message}<span className="score-chip">{result.score} / 100</span></h3>
      {result.xp_gained > 0 && <p className="xp-line">+{result.xp_gained} XP earned</p>}
      {d.unverified && <div className="callout callout-warn">{d.note}</div>}
      {d.compile_error && <pre className="cm-output-pre cm-output-err">{d.compile_error}</pre>}
      {d.tests?.length > 0 && (
        <div>
          <h4>Tests: {d.passed_tests} of {d.total_tests} passed</h4>
          <div className="test-list mt-4">
            {d.tests.map((t, i) => (
              <div key={i} className={`test ${t.passed ? 'test-ok' : 'test-bad'}`}>
                {t.passed ? <LuCheck aria-hidden="true" /> : <LuX aria-hidden="true" />}<span>{t.hidden ? `Hidden test ${i + 1}` : `Test ${i + 1}`}{t.timed_out ? ': time limit exceeded' : ''}</span>
                {!t.hidden && !t.passed && (
                  <div className="test-detail">
                    {t.input && <div>Input: <code>{oneLine(t.input)}</code></div>}
                    <div>Expected: <code>{oneLine(t.expected)}</code></div>
                    <div>Got: <code>{oneLine(t.actual) || '(nothing)'}</code></div>
                    {t.error && <pre className="cm-output-pre cm-output-err">{t.error}</pre>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
      {d.key_points && <ul className="plain-list">{d.key_points.map((k, i) => <li key={i} className="test"><span className={k.covered ? 'test-ok' : 'faint'}>{k.covered ? <LuCheck aria-hidden="true" /> : <LuX aria-hidden="true" />}</span>{k.point}</li>)}</ul>}
      {d.note && !d.unverified && <p>{d.note}</p>}
      {d.explanation_note && <p>{d.explanation_note}</p>}
      {d.ai?.feedback && <div className="ai-box"><b>AI review</b><p>{d.ai.feedback}</p>{d.ai.hint && !result.passed && <p>Hint: {d.ai.hint}</p>}</div>}
      {d.static?.length > 0 && <details><summary>Code quality suggestions ({d.static.length})</summary><ul className="plain-list mt-4">{d.static.map((s, i) => <li key={i}>Line {s.line}: {s.message}</li>)}</ul></details>}
      {!result.passed && result.next_hint && <div className="hint-box"><b>Hint</b><p>{result.next_hint}</p></div>}
      {result.explanation && <div><h4>Explanation</h4><Markdown content={result.explanation} /></div>}
      {result.solution && <details><summary>Show the reference solution</summary><Markdown content={'```\n' + result.solution + '\n```'} /></details>}
    </section>
  );
}
