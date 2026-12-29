import { useEffect, useEffectEvent, useState } from 'react';
import type { NoteKind } from '../app/use-note';
import { useTexts } from '../i18n/language';
import { useLeaveSoftly } from '../motion/leave-softly';
import { Button } from './Button';
import { joinClasses } from './join-classes';
import styles from './StatusNote.module.css';

/** Long enough to read, short enough not to cover something for long. */
const STAYS_MS = 6_000;
/** With something to undo there is more to think about. */
const UNDO_MS = 12_000;

const icons: Record<NoteKind, string> = {
  done: 'M3.5 8.5 6.5 11.5 12.5 4.5',
  problem: 'M8 3.5v5.5M8 12v.5',
  ask: 'M5.8 6a2.2 2.2 0 1 1 3.3 1.9C8.3 8.4 8 8.8 8 9.6M8 12v.5',
};

interface StatusNoteProps {
  kind: NoteKind;
  text: string;
  onOpen?: (() => void) | undefined;
  onUndo?: (() => void) | undefined;
  onClose: () => void;
}

/** One message in the corner. It waits as long as the mouse or the focus is on it. */
export function StatusNote({ kind, text, onOpen, onUndo, onClose }: StatusNoteProps) {
  const texts = useTexts();
  const ref = useLeaveSoftly();
  const [isHeld, setIsHeld] = useState(false);
  const close = useEffectEvent(onClose);
  const stays = onUndo ? UNDO_MS : STAYS_MS;
  const isPassing = kind === 'done' && !isHeld;
  useEffect(() => {
    if (!isPassing) return;
    const timer = setTimeout(() => {
      close();
    }, stays);
    return () => {
      clearTimeout(timer);
    };
  }, [isPassing, stays]);
  const hold = () => {
    setIsHeld(true);
  };
  const letGo = () => {
    setIsHeld(false);
  };
  return (
    <section
      ref={ref}
      className={joinClasses(styles['note'], styles[kind])}
      onMouseEnter={hold}
      onMouseLeave={letGo}
      onFocus={hold}
      onBlur={letGo}
    >
      <svg viewBox="0 0 16 16" className={styles['icon']} aria-hidden="true">
        <path d={icons[kind]} />
      </svg>
      <div className={styles['content']}>
        <p role={kind === 'problem' ? 'alert' : undefined}>{text}</p>
        {onUndo && <Button onClick={onUndo}>{texts.note.undo}</Button>}
        {onOpen && <Button onClick={onOpen}>{texts.note.open}</Button>}
      </div>
      <button
        type="button"
        className={styles['close']}
        aria-label={texts.note.close}
        onClick={onClose}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 4 8 8M12 4l-8 8" />
        </svg>
      </button>
    </section>
  );
}
