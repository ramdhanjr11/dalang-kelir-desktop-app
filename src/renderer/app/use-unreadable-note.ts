import { useEffect } from 'react';
import type { ShowNote } from './use-note';

/** Tells once, when the app opens, that some of what was saved is left out. */
export function useUnreadableNote(show: ShowNote): void {
  useEffect(() => {
    let isGone = false;
    void window.dalang.countUnreadable().then((result) => {
      if (isGone || !result.ok || result.value === 0) return;
      show(({ broken }) => broken.unreadable(result.value), { kind: 'problem' });
    });
    return () => {
      isGone = true;
    };
  }, [show]);
}
