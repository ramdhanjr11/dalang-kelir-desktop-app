import styles from './StatusNote.module.css';

/** Keep it on the page while empty, so screen readers announce each change. */
export function StatusNote({ text }: { text: string }) {
  return (
    <p className={styles['note']} aria-live="polite">
      {/* A new key plays the entrance again for every new message. */}
      <span key={text} className={styles['text']}>
        {text}
      </span>
    </p>
  );
}
