import { useState } from 'react';
import type { useUnsent } from '../../app/use-unsent';
import { useTexts } from '../../i18n/language';

/** Sends what was typed and attached, or stops the answer. `error` says why it did not work. */
export function useSend(projectId: string, { change, read, files }: ReturnType<typeof useUnsent>) {
  const texts = useTexts();
  const [error, setError] = useState<string>();
  const send = async (message: string) => {
    if (!message.trim()) {
      setError(texts.chat.missing);
      return;
    }
    // Cleared at once, so the next message can be typed. It comes back if sending fails.
    change({ text: '', files: [] });
    const result = await window.dalang.sendMessage({ projectId, text: message, files });
    if (result.ok) return;
    const newer = read();
    change({
      text: newer.text || message,
      files: newer.files.length > 0 ? newer.files : files,
    });
    setError(texts.refusals[result.reason]);
  };
  const stop = async () => {
    const result = await window.dalang.stopAnswer({ projectId });
    if (!result.ok) setError(texts.refusals[result.reason]);
  };
  return { error, setError, send, stop };
}
