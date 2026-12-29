import { createContext, use } from 'react';
import type { Result } from '../../shared/api';
import type { Texts } from '../i18n/en';

/** Written with the texts of the language in use, so a message follows a language change. */
export type Note = (texts: Texts) => string;

/** Only `done` goes away by itself. */
export type NoteKind = 'done' | 'problem' | 'ask';

export interface NoteOptions {
  kind?: NoteKind;
  /** Gives the note a button that takes it back. */
  onUndo?: () => void;
  /** Gives the note a button that opens this task. */
  task?: { projectId: string; taskId: string };
}

export type ShowNote = (note: Note, options?: NoteOptions) => void;

export const NoteContext = createContext<ShowNote>(() => undefined);

export function useNote(): ShowNote {
  return use(NoteContext);
}

export function reportWith(showNote: ShowNote) {
  return (result: Result<unknown>, note?: Note): void => {
    if (!result.ok) showNote(({ refusals }) => refusals[result.reason], { kind: 'problem' });
    else if (note) showNote(note);
  };
}

/** Says why something was refused, or shows the note if it went well. */
export function useReport() {
  return reportWith(useNote());
}
