import { memo } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import styles from './Markdown.module.css';

const plugins = [remarkGfm];

const components: Components = {
  // The screen and its panels already use the first two levels.
  h1: 'h3',
  h2: 'h4',
  h3: 'h5',
  h4: 'h6',
  h5: 'h6',
  a: ({ href, children }) => (
    // The title shows where a link really goes, because an AI wrote its text.
    <a
      href={href}
      title={href}
      onClick={(event) => {
        event.preventDefault();
        if (href) void window.dalang.openLink({ url: href });
      }}
    >
      {children}
    </a>
  ),
  table: ({ children }) => (
    <div className={styles['wide']} tabIndex={0}>
      <table>{children}</table>
    </div>
  ),
  pre: ({ children }) => (
    <pre className={styles['code']} tabIndex={0}>
      {children}
    </pre>
  ),
  // Loading an image would tell its server that somebody read this.
  img: ({ alt }) => <>{alt}</>,
};

/** Text of an AI with its formatting. Drawn once, because a chat can have hundreds. HTML in it stays text. */
export const Markdown = memo(function Markdown({ text }: { text: string }) {
  return (
    <div className={styles['markdown']}>
      <ReactMarkdown remarkPlugins={plugins} components={components}>
        {text}
      </ReactMarkdown>
    </div>
  );
});
