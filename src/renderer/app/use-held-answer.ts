import { createContext, use, useEffect, useRef, useState } from 'react';
import type { Result } from '../../shared/api';
import type { Note } from './use-note';

/** Long enough to notice a mistake, short enough that an agent does not wait for nothing. */
const HOLD_MS = 8_000;

interface HeldAnswer {
  itemId: string;
  title: string;
  send: () => Promise<Result<null>>;
  /** Shown once it was sent. */
  note: Note;
}

/**
 * Keeps an answer back for a moment, so it can still be undone. A new answer sends the one
 * before it. An answer that is still held when the app closes was never given.
 */
export function useHolding(showNote: (note: Note) => void) {
  const [held, setHeld] = useState<HeldAnswer>();
  /** Answered items, also while the main process still has to hear about it. */
  const [hidden, setHidden] = useState<readonly string[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(
    () => () => {
      clearTimeout(timer.current);
    },
    [],
  );

  const show = (itemId: string) => {
    setHidden((ids) => ids.filter((id) => id !== itemId));
  };
  const send = async (answer: HeldAnswer) => {
    setHeld((current) => (current === answer ? undefined : current));
    const result = await answer.send();
    if (result.ok) {
      showNote(answer.note);
      return;
    }
    show(answer.itemId);
    showNote(({ refusals }) => refusals[result.reason]);
  };
  return {
    held,
    hidden,
    hold: (answer: HeldAnswer) => {
      clearTimeout(timer.current);
      if (held) void send(held);
      setHidden((ids) => [...ids, answer.itemId]);
      setHeld(answer);
      timer.current = setTimeout(() => void send(answer), HOLD_MS);
    },
    undo: () => {
      clearTimeout(timer.current);
      if (held) show(held.itemId);
      setHeld(undefined);
    },
  };
}
type Holding = ReturnType<typeof useHolding>;

export const HeldAnswerContext = createContext<Holding | undefined>(undefined);

export function useHeldAnswer(): Holding {
  const holding = use(HeldAnswerContext);
  if (!holding) throw new Error('This only works inside HeldAnswerContext.');
  return holding;
}
