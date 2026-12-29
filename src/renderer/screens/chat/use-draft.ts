import { useEffect, useState } from 'react';
import type { Chat, Draft } from '../../../shared/chat';

/** What Dalang is writing right now, until the finished answer is in the chat. */
export function useDraft(projectId: string, chat: Chat | undefined): string {
  const [draft, setDraft] = useState<Draft>();
  useEffect(
    () =>
      window.dalang.onDraft((next) => {
        if (next.projectId === projectId) setDraft(next);
      }),
    [projectId],
  );
  const isNewest = draft && chat?.isThinking && draft.after === chat.messages.at(-1)?.id;
  return isNewest ? draft.text : '';
}
