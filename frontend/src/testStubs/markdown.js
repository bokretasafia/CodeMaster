// react-markdown is ESM-only; in jest we only need its text. (The production build compiles the real one.)
import React from 'react';
export default function ReactMarkdown({ children }) { return <div data-testid="md">{children}</div>; }
