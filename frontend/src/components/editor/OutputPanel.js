import React from 'react';

/** Result of POST /sandbox/run (or a pair-room run_result). */
export default function OutputPanel({ result, running }) {
  if (running) return <div className="cm-output"><div className="cm-output-head">Running…</div></div>;
  if (!result) return <div className="cm-output cm-output-empty">Output appears here. Press <b>Run</b> (Ctrl/⌘ + Enter).</div>;
  const failed = result.compile_error || result.timed_out || (result.exit_code !== 0 && result.exit_code !== null);
  return (
    <div className={`cm-output ${failed ? 'cm-output-fail' : ''}`}>
      <div className="cm-output-head">
        {result.unavailable ? 'Execution unavailable' : result.compile_error ? 'Compilation error' : result.timed_out ? 'Time limit exceeded'
          : failed ? `Exited with code ${result.exit_code}` : 'Finished successfully'}
        {!result.unavailable && <span className="cm-output-time">{result.time_ms} ms</span>}
      </div>
      {result.stdout && <pre className="cm-output-pre">{result.stdout}</pre>}
      {result.stderr && <pre className="cm-output-pre cm-output-err">{result.stderr}</pre>}
      {!result.stdout && !result.stderr && !failed && <pre className="cm-output-pre cm-muted">(no output)</pre>}
    </div>
  );
}
