import React, { useMemo, useRef } from 'react';
import { highlight } from '../../utils/prism';

const INDENT = '    ';

/** Dependency-free code editor: transparent <textarea> over a Prism-highlighted <pre>. */
export default function CodeEditor({ value, onChange, language = 'python', readOnly = false, minHeight = 200, placeholder, onRun, label = 'Code editor' }) {
  const ta = useRef(null);
  const html = useMemo(() => highlight((value || '') + ((value || '').endsWith('\n') ? ' ' : ''), language), [value, language]);

  const setValue = (next, caret) => {
    onChange(next);
    requestAnimationFrame(() => { if (ta.current) { ta.current.selectionStart = ta.current.selectionEnd = caret; } });
  };

  const onKeyDown = (e) => {
    if (readOnly) return;
    const el = e.target;
    const { selectionStart: s, selectionEnd: en, value: v } = el;
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onRun) { e.preventDefault(); onRun(); return; }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = v.lastIndexOf('\n', s - 1) + 1;
        if (v.slice(lineStart, lineStart + 4) === INDENT) setValue(v.slice(0, lineStart) + v.slice(lineStart + 4), Math.max(lineStart, s - 4));
      } else {
        setValue(v.slice(0, s) + INDENT + v.slice(en), s + INDENT.length);
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const lineStart = v.lastIndexOf('\n', s - 1) + 1;
      const line = v.slice(lineStart, s);
      let indent = /^\s*/.exec(line)[0];
      if (/[:{([]\s*$/.test(line)) indent += INDENT;
      const ins = `\n${indent}`;
      setValue(v.slice(0, s) + ins + v.slice(en), s + ins.length);
    }
  };

  return (
    <div className="cm-editor" style={{ minHeight }} data-language={language}>
      <pre className={`cm-editor-pre language-${language}`} aria-hidden="true"><code dangerouslySetInnerHTML={{ __html: html }} /></pre>
      <textarea
        ref={ta} className="cm-editor-input" value={value} readOnly={readOnly} spellCheck={false} autoCapitalize="off" autoCorrect="off"
        aria-label={label} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} onKeyDown={onKeyDown}
      />
    </div>
  );
}
