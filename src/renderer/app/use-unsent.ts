import { createContext, useContext, useState } from 'react';

/** What was typed but not sent, per project. It is gone when the app closes. */
export const UnsentContext = createContext(new Map<string, string>());

export function useUnsent(projectId: string) {
  const unsent = useContext(UnsentContext);
  const [text, setText] = useState(() => unsent.get(projectId) ?? '');
  const write = (next: string) => {
    unsent.set(projectId, next);
    setText(next);
  };
  /** The newest text, also when a request took a while. */
  const read = () => unsent.get(projectId) ?? '';
  return { text, write, read };
}
