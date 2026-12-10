import React from 'react';
import CodeEditor from '../editor/CodeEditor';
import { highlight } from '../../utils/prism';

/** Read-only numbered code listing (optionally lines are selectable for "Identify the error"). */
export function CodeListing({ code, language, selectable = false, selected, onSelect }) {
  const lines = (code || '').split('\n');
  return (
    <div className="cm-listing" role={selectable ? 'radiogroup' : undefined} aria-label="Code">
      {lines.map((l, i) => (
        <div
          key={i}
          className={`cm-listing-line${selectable ? ' cm-selectable' : ''}${selected === i + 1 ? ' cm-selected' : ''}`}
          onClick={selectable ? () => onSelect(i + 1) : undefined}
          role={selectable ? 'radio' : undefined} aria-checked={selectable ? selected === i + 1 : undefined} tabIndex={selectable ? 0 : undefined}
          onKeyDown={selectable ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(i + 1); } } : undefined}
        >
          <span className="cm-lineno">{i + 1}</span>
          <code className={`language-${language}`} dangerouslySetInnerHTML={{ __html: highlight(l, language) || ' ' }} />
        </div>
      ))}
    </div>
  );
}

const Terminal = ({ children }) => <div className="terminal">{children}</div>;

/** One answer widget per exercise type. `value` / `onChange` hold the answer object sent to /submit. */
export default function AnswerInput({ exercise, value, onChange, onRun }) {
  const { type, payload } = exercise;
  const lang = payload.language;
  const set = (patch) => onChange({ ...value, ...patch });

  switch (type) {
    case 'mcq':
      return (
        <Terminal>
          <fieldset className="cm-options"><legend className="cm-sr">Choose one answer</legend>
            {payload.options.map((o, i) => (
              <label key={i} className={`cm-option${value.choice === i ? ' cm-option-on' : ''}`}>
                <input type="radio" name="mcq" checked={value.choice === i} onChange={() => set({ choice: i })} /> <span>{o}</span>
              </label>
            ))}
          </fieldset>
        </Terminal>
      );
    case 'true_false':
      return (
        <Terminal>
          <fieldset className="cm-options cm-options-row"><legend className="cm-sr">True or false</legend>
            {[[true, 'True'], [false, 'False']].map(([v, label]) => (
              <label key={label} className={`cm-option${value.choice === v ? ' cm-option-on' : ''}`}>
                <input type="radio" name="tf" checked={value.choice === v} onChange={() => set({ choice: v })} /> <span>{label}</span>
              </label>
            ))}
          </fieldset>
        </Terminal>
      );
    case 'match':
      return (
        <Terminal>
          <div className="cm-match">
            {payload.left.map((term) => (
              <div key={term} className="cm-match-row">
                <span className="cm-match-term">{term}</span>
                <select aria-label={`Match for ${term}`} value={(value.pairs || {})[term] || ''} onChange={(e) => set({ pairs: { ...(value.pairs || {}), [term]: e.target.value } })}>
                  <option value="">— choose —</option>
                  {payload.right.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            ))}
          </div>
        </Terminal>
      );
    case 'identify_error':
      return (
        <Terminal>
          <p className="cm-hint-text">Click the faulty line, then choose the kind of error.</p>
          <CodeListing code={payload.code} language={lang} selectable selected={value.line} onSelect={(n) => set({ line: n })} />
          <div className="cm-options cm-options-row">
            {payload.error_types.map((t) => (
              <label key={t} className={`cm-option${value.type === t ? ' cm-option-on' : ''}`}>
                <input type="radio" name="etype" checked={value.type === t} onChange={() => set({ type: t })} /> <span>{t} error</span>
              </label>
            ))}
          </div>
        </Terminal>
      );
    case 'predict_output':
    case 'explain_code':
      return (
        <Terminal>
          <textarea
            className="terminal-input cm-terminal-text" rows={type === 'explain_code' ? 6 : 4} value={value.text || ''} onChange={(e) => set({ text: e.target.value })}
            placeholder={type === 'predict_output' ? 'Type exactly what the program prints…' : 'Explain what this code does, step by step…'}
            aria-label="Your answer" spellCheck={type === 'explain_code'}
          />
        </Terminal>
      );
    case 'spot_error':
      return (
        <Terminal>
          <label className="cm-label-dark">1. What is wrong? (explain)</label>
          <textarea className="terminal-input cm-terminal-text" rows={3} value={value.explanation || ''} onChange={(e) => set({ explanation: e.target.value })} placeholder="Describe the error and where it is…" />
          <label className="cm-label-dark">2. Corrected code</label>
          <CodeEditor value={value.code ?? payload.code} onChange={(code) => set({ code })} language={lang} minHeight={160} onRun={onRun} />
        </Terminal>
      );
    case 'complete_code':
    case 'write_code':
      return (
        <Terminal>
          <label className="cm-label-dark">{type === 'complete_code' ? 'Replace every ___ with code' : 'Your solution'}</label>
          <CodeEditor value={value.code ?? payload.code} onChange={(code) => set({ code })} language={lang} minHeight={220} onRun={onRun} />
        </Terminal>
      );
    default:
      return null;
  }
}

/** Initial answer state for an exercise. */
export function initialAnswer(exercise) {
  const p = exercise.payload;
  if (['complete_code', 'write_code', 'spot_error'].includes(exercise.type)) return { code: p.code || '', explanation: '' };
  if (exercise.type === 'match') return { pairs: {} };
  return {};
}

/** Is there enough of an answer to submit? */
export function isAnswered(exercise, a) {
  switch (exercise.type) {
    case 'mcq': return typeof a.choice === 'number';
    case 'true_false': return typeof a.choice === 'boolean';
    case 'match': return Object.values(a.pairs || {}).filter(Boolean).length === exercise.payload.left.length;
    case 'identify_error': return !!a.line && !!a.type;
    case 'predict_output': case 'explain_code': return !!(a.text || '').trim();
    case 'spot_error': return !!(a.code || '').trim() && (a.explanation || '').trim().length > 0;
    default: return !!(a.code || '').trim();
  }
}
