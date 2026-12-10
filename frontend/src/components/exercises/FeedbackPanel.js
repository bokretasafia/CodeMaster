import React from 'react';
import Markdown from '../ui/Markdown';

/** Renders the evaluation returned by POST /exercises/:id/submit/. */
export default function FeedbackPanel({ result }) {
  if (!result) return null;
  const d = result.details || {};
  return (
    <div className={`feedback ${result.passed ? 'correct' : 'incorrect'}`} aria-live="polite">
      <h3>{result.passed ? '✅ ' : '❌ '}{result.message} <span className="cm-score">{result.score}/100</span></h3>
      {result.xp_gained > 0 && <p className="cm-xp-line">+{result.xp_gained} XP earned</p>}
      {d.unverified && <p className="cm-note">⚠️ {d.note}</p>}
      {d.compile_error && <pre className="cm-output-pre cm-output-err">{d.compile_error}</pre>}
      {d.tests?.length > 0 && (
        <div className="cm-tests">
          <h4>Tests ({d.passed_tests}/{d.total_tests})</h4>
          {d.tests.map((t, i) => (
            <div key={i} className={`cm-test ${t.passed ? 'cm-test-ok' : 'cm-test-bad'}`}>
              <b>{t.passed ? '✔' : '✘'} {t.hidden ? `Hidden test ${i + 1}` : `Test ${i + 1}`}</b>
              {!t.hidden && !t.passed && (
                <div className="cm-test-detail">
                  {t.input && <div>Input: <code>{t.input.replace(/\n/g, ' ⏎ ')}</code></div>}
                  <div>Expected: <code>{(t.expected || '').replace(/\n/g, ' ⏎ ')}</code></div>
                  <div>Got: <code>{(t.actual || '(nothing)').replace(/\n/g, ' ⏎ ')}</code></div>
                  {t.error && <pre className="cm-output-pre cm-output-err">{t.error}</pre>}
                </div>
              )}
              {t.timed_out && <div className="cm-test-detail">Time limit exceeded</div>}
            </div>
          ))}
        </div>
      )}
      {d.key_points && (
        <ul className="cm-keypoints">{d.key_points.map((k, i) => <li key={i}>{k.covered ? '✔' : '○'} {k.point}</li>)}</ul>
      )}
      {d.note && !d.unverified && <p>{d.note}</p>}
      {d.explanation_note && <p>{d.explanation_note}</p>}
      {d.ai?.feedback && <div className="cm-ai-box"><b>🤖 AI review</b><p>{d.ai.feedback}</p>{d.ai.hint && !result.passed && <p><i>Hint: {d.ai.hint}</i></p>}</div>}
      {d.static?.length > 0 && (
        <details className="cm-static"><summary>Code quality suggestions ({d.static.length})</summary>
          <ul>{d.static.map((s, i) => <li key={i}>Line {s.line}: {s.message}</li>)}</ul></details>
      )}
      {!result.passed && result.next_hint && <div className="hints-section"><h4>Hint</h4><p>{result.next_hint}</p></div>}
      {result.explanation && <div className="cm-explain"><h4>Explanation</h4><Markdown content={result.explanation} /></div>}
      {result.solution && <details className="cm-solution"><summary>Show reference solution</summary><Markdown content={'```\n' + result.solution + '\n```'} /></details>}
    </div>
  );
}
