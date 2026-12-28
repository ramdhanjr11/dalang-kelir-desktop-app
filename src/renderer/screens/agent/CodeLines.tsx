import { useState } from 'react';
import type { ChangedLine } from '../../../shared/work';
import { joinClasses } from '../../components/join-classes';
import styles from './CodeLines.module.css';

/** The same as in the stylesheet. */
const LINE_HEIGHT = 26;
/** More than fit on a large screen, so scrolling never shows an empty area. */
const DRAWN = 120;
const BEFORE = 30;

const signs: Record<ChangedLine['kind'], string> = {
  added: '+',
  removed: '-',
  same: ' ',
  gap: '⋯',
};

interface CodeLinesProps {
  label: string;
  lines: ChangedLine[];
}

/** Draws only the lines around the visible part, so a very long file stays smooth. */
export function CodeLines({ label, lines }: CodeLinesProps) {
  const [first, setFirst] = useState(0);
  const longest = lines.reduce((length, { text }) => Math.max(length, text.length), 0);
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className={styles['view']}
      onScroll={({ currentTarget }) => {
        const line = Math.floor(currentTarget.scrollTop / LINE_HEIGHT) - BEFORE;
        // In steps, so most scrolling draws nothing new.
        setFirst(Math.max(0, line - (line % 10)));
      }}
    >
      <div
        className={styles['lines']}
        style={{ height: lines.length * LINE_HEIGHT, minWidth: `${String(longest + 12)}ch` }}
      >
        <div style={{ transform: `translateY(${String(first * LINE_HEIGHT)}px)` }}>
          {lines.slice(first, first + DRAWN).map(({ kind, number, text }, index) => (
            <div key={first + index} className={joinClasses(styles['line'], styles[kind])}>
              <span className={styles['number']}>{number}</span>
              <span>
                {signs[kind]}
                {text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
