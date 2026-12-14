import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { highlight } from '../../utils/prism';

/** Markdown renderer. Raw HTML is NOT rendered (LLM output is untrusted); code blocks are syntax-highlighted. */
export default function Markdown({ content, className = '' }) {
  return (
    <div className={`prose ${className}`} data-testid="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <>{children}</>,
          code({ className: cn, children }) {
            const text = String(children);
            const lang = /language-([\w+-]+)/.exec(cn || '')?.[1];
            if (lang || text.includes('\n')) {
              return (
                <div className="codeblock">
                  {lang && <span className="codelang">{lang}</span>}
                  <pre className={`language-${lang || 'text'}`} tabIndex={0}><code dangerouslySetInnerHTML={{ __html: highlight(text.replace(/\n$/, ''), lang || 'text') }} /></pre>
                </div>
              );
            }
            return <code>{children}</code>;
          },
          table: ({ node, ...props }) => <div className="table-scroll"><table {...props} /></div>,
          a: ({ node, children, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener">{children}</a>,
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
