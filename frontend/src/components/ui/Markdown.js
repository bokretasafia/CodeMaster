import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { highlight } from '../../utils/prism';

const cls = (name) => ({ node, ...props }) => React.createElement(name.tag, { className: name.cls, ...props });

/** Markdown renderer. Raw HTML is NOT rendered (LLM output is untrusted), code blocks are Prism-highlighted. */
export default function Markdown({ content }) {
  return (
    <div className="markdown-content">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          pre: ({ children }) => <>{children}</>,
          code({ className, children }) {
            const text = String(children);
            const lang = /language-([\w+-]+)/.exec(className || '')?.[1];
            if (lang || text.includes('\n')) {
              const code = text.replace(/\n$/, '');
              return (
                <div className="cm-codeblock">
                  {lang && <span className="cm-codelang">{lang}</span>}
                  <pre className={`language-${lang || 'text'}`}><code dangerouslySetInnerHTML={{ __html: highlight(code, lang || 'text') }} /></pre>
                </div>
              );
            }
            return <code className="inline-code">{children}</code>;
          },
          p: cls({ tag: 'p', cls: 'markdown-paragraph' }),
          h1: cls({ tag: 'h1', cls: 'markdown-h1' }),
          h2: cls({ tag: 'h2', cls: 'markdown-h2' }),
          h3: cls({ tag: 'h3', cls: 'markdown-h3' }),
          ul: cls({ tag: 'ul', cls: 'markdown-list' }),
          ol: cls({ tag: 'ol', cls: 'markdown-list' }),
          li: cls({ tag: 'li', cls: 'markdown-list-item' }),
          blockquote: cls({ tag: 'blockquote', cls: 'markdown-blockquote' }),
          hr: cls({ tag: 'hr', cls: 'markdown-hr' }),
          table: ({ node, ...props }) => <div className="cm-table-wrap"><table className="markdown-table" {...props} /></div>,
          a: ({ node, children, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener">{children}</a>,
        }}
      >
        {content || ''}
      </ReactMarkdown>
    </div>
  );
}
