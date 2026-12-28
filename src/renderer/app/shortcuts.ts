import { useEffect, useRef } from 'react';

/** Ctrl with one key. None of these does anything in a text field, so typing stays safe. */
export const shortcuts = {
  search: 'Ctrl+K',
  inbox: 'Ctrl+I',
  board: 'Ctrl+B',
  agent: 'Ctrl+E',
  changes: 'Ctrl+D',
} as const;

/** For the projects on the left, from the top. */
export const projectShortcut = (index: number): string => `Ctrl+${String(index + 1)}`;

export interface Shortcut {
  keys?: string | undefined;
  run: () => void;
}

/** On some keyboards Ctrl with Alt types a character, so that is never a shortcut. */
const readKeys = ({ key, ctrlKey, altKey, shiftKey, metaKey }: KeyboardEvent) =>
  ctrlKey && !altKey && !shiftKey && !metaKey ? `Ctrl+${key.toUpperCase()}` : undefined;

/** Listens everywhere in the window, except while a dialog waits for an answer. */
export function useShortcuts(list: Shortcut[]): void {
  const newest = useRef(list);
  useEffect(() => {
    newest.current = list;
  });
  useEffect(() => {
    const listen = (event: KeyboardEvent) => {
      const keys = readKeys(event);
      const found = keys && newest.current.find((shortcut) => shortcut.keys === keys);
      if (!found) return;
      event.preventDefault();
      if (!event.repeat && !document.querySelector('dialog[open]')) found.run();
    };
    window.addEventListener('keydown', listen);
    return () => {
      window.removeEventListener('keydown', listen);
    };
  }, []);
}
