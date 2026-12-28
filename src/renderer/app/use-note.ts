import { createContext, use } from 'react';
import type { Texts } from '../i18n/en';

/** Written with the texts of the language in use, so a message follows a language change. */
export type Note = (texts: Texts) => string;

export const NoteContext = createContext<(note: Note) => void>(() => undefined);

export function useNote(): (note: Note) => void {
  return use(NoteContext);
}
