import type { ReactNode } from 'react';
import styles from './AgentRow.module.css';

interface RuleRowProps {
  name: string;
  /** What the row says while it is closed. */
  summary: string;
  children: ReactNode;
}

/** One line per agent. A click opens what can be changed. */
export function RuleRow({ name, summary, children }: RuleRowProps) {
  return (
    <details className={styles['row']}>
      <summary className={styles['line']}>
        <svg aria-hidden="true" viewBox="0 0 16 16">
          <path d="M6 3.5 10.5 8 6 12.5" />
        </svg>
        <h3>{name}</h3>
        <span className={styles['summary']}>{summary}</span>
      </summary>
      <div className={styles['details']}>{children}</div>
    </details>
  );
}
