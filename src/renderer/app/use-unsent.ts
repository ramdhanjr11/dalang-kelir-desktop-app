import { createContext, useContext, useState } from 'react';
import type { MessageFile } from '../../shared/message-file';

export interface Unsent {
  text: string;
  files: MessageFile[];
}
const nothing: Unsent = { text: '', files: [] };

/** What was typed or attached but not sent, per project. It is gone when the app closes. */
export const UnsentContext = createContext(new Map<string, Unsent>());

export function useUnsent(projectId: string) {
  const all = useContext(UnsentContext);
  /** The newest state, also when something took a while. */
  const read = () => all.get(projectId) ?? nothing;
  const [unsent, setUnsent] = useState(read);
  const change = (part: Partial<Unsent>) => {
    const next = { ...read(), ...part };
    all.set(projectId, next);
    setUnsent(next);
  };
  return { ...unsent, change, read };
}
