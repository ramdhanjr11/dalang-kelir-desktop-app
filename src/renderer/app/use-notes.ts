import { useCallback, useRef, useState } from 'react';
import { RECOVERED } from '../../shared/request-names';
import type { Note, NoteOptions, ShowNote } from './use-note';

const MOST = 3;

export interface ShownNote extends NoteOptions {
  id: number;
  note: Note;
}

/** Said once after the page had crashed. */
function readFirstNotes(): ShownNote[] {
  if (location.hash !== `#${RECOVERED}`) return [];
  history.replaceState(null, '', location.pathname);
  return [{ id: 0, kind: 'problem', note: ({ broken }) => broken.recovered }];
}

/** Room for a new note. What goes away by itself has to go first. */
function makeRoom(notes: ShownNote[]): ShownNote[] {
  if (notes.length < MOST) return notes;
  const oldest = notes.find(({ kind }) => !kind || kind === 'done') ?? notes[0];
  return notes.filter((note) => note !== oldest);
}

/** The newest few messages, oldest first. */
export function useNotes() {
  const [notes, setNotes] = useState(readFirstNotes);
  const lastId = useRef(0);
  const show = useCallback<ShowNote>((note, options) => {
    lastId.current += 1;
    const next = { ...options, note, id: lastId.current };
    setNotes((all) => [...makeRoom(all), next]);
  }, []);
  const close = useCallback((id: number) => {
    setNotes((all) => all.filter((note) => note.id !== id));
  }, []);
  /** For a task that no longer waits, or that the user looks at. */
  const closeTask = useCallback((taskId: string) => {
    setNotes((all) => {
      const rest = all.filter(({ task }) => task?.taskId !== taskId);
      // The same list means that nothing has to be drawn again.
      return rest.length === all.length ? all : rest;
    });
  }, []);
  return { notes, show, close, closeTask };
}
