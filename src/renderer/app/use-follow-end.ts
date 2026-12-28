import { useLayoutEffect, useRef, type UIEvent } from 'react';

/** How close to the end still counts as reading the newest line. */
const NEAR_END = 120;

/**
 * Keeps a growing list at its end, but never pulls the user away from something older.
 * `newest` changes with every new line. `isForced` scrolls in any case.
 */
export function useFollowEnd(newest: unknown, isForced = false) {
  const ref = useRef<HTMLDivElement>(null);
  const isAtEnd = useRef(true);
  useLayoutEffect(() => {
    const list = ref.current;
    if (list && (isAtEnd.current || isForced)) list.scrollTop = list.scrollHeight;
  }, [newest, isForced]);
  const onScroll = ({ currentTarget }: UIEvent) => {
    const { scrollHeight, scrollTop, clientHeight } = currentTarget;
    isAtEnd.current = scrollHeight - scrollTop - clientHeight < NEAR_END;
  };
  return { ref, onScroll };
}
