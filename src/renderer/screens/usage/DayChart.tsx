import { useState, type KeyboardEvent } from 'react';
import { GlassPanel } from '../../components/GlassPanel';
import { useLanguage, useTexts } from '../../i18n/language';
import { chooseScale } from './choose-scale';
import styles from './DayChart.module.css';
import { formatDay } from './format-day';

interface DayChartProps {
  title: string;
  /** One for every day, oldest first. */
  values: { day: string; value: number }[];
  format: (value: number) => string;
  /** The smallest distance between two lines that makes sense. */
  smallestStep: number;
  limit?: { value: number; text: string } | undefined;
}

const LABELS = 4;

/** Which bar an arrow key goes to, if it is one that moves. */
function findNext(key: string, index: number, count: number): number | undefined {
  const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: count - 1 }[key];
  return next === undefined ? undefined : Math.min(count - 1, Math.max(0, next));
}

/** A bar for every day. Its value shows on hover and with the arrow keys. */
export function DayChart({ title, values, format, smallestStep, limit }: DayChartProps) {
  const { today } = useTexts().usage;
  const { language } = useLanguage();
  const last = values.length - 1;
  const [reachable, setReachable] = useState(last);
  const highest = Math.max(limit?.value ?? 0, ...values.map(({ value }) => value));
  const lines = chooseScale(highest, smallestStep);
  const top = lines.at(-1) ?? 1;
  const heightOf = (value: number) => `${String((value / top) * 100)}%`;
  const every = Math.ceil(values.length / LABELS);
  const nameOf = (day: string, index: number) =>
    index === last ? today : formatDay(day, language);
  const move = (event: KeyboardEvent<HTMLElement>, index: number) => {
    const next = findNext(event.key, index, values.length);
    if (next === undefined) return;
    event.preventDefault();
    setReachable(next);
    event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus();
  };
  return (
    <GlassPanel className={styles['panel']} aria-label={title}>
      <h2 className={styles['title']}>{title}</h2>
      <div className={styles['plot']}>
        {lines.map((line) => (
          <div key={line} className={styles['line']} style={{ bottom: heightOf(line) }}>
            <span>{format(line)}</span>
          </div>
        ))}
        {limit && (
          <div className={styles['limit']} style={{ bottom: heightOf(limit.value) }}>
            <span>{limit.text}</span>
          </div>
        )}
        <div className={styles['bars']} role="group" aria-label={title}>
          {values.map(({ day, value }, index) => (
            <button
              key={day}
              type="button"
              className={styles['bar']}
              tabIndex={index === Math.min(reachable, last) ? 0 : -1}
              aria-label={`${nameOf(day, index)}: ${format(value)}`}
              onKeyDown={(event) => {
                move(event, index);
              }}
            >
              <span className={styles['fill']} style={{ height: heightOf(value) }} />
              <span aria-hidden="true" className={styles['tip']}>
                {nameOf(day, index)}
                <strong>{format(value)}</strong>
              </span>
              {(last - index) % every === 0 && (
                <span aria-hidden="true" className={styles['label']}>
                  {nameOf(day, index)}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
    </GlassPanel>
  );
}
