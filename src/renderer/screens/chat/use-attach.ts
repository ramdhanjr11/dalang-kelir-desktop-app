import { FILES_PER_MESSAGE, type MessageFile } from '../../../shared/message-file';
import type { useUnsent } from '../../app/use-unsent';
import { useTexts } from '../../i18n/language';
import { readFile } from './read-file';

/** Adds files to the message that is being written, and says why one was left out. */
export function useAttach(
  { change, read }: ReturnType<typeof useUnsent>,
  onProblem: (text: string) => void,
) {
  const { files: texts } = useTexts().chat;
  return async (chosen: File[]) => {
    const problems: string[] = [];
    const good: MessageFile[] = [];
    for (const file of chosen) {
      const result = await readFile(file);
      if (typeof result === 'string') problems.push(texts.problems[result](file.name));
      else good.push(result);
    }
    const files = [...read().files, ...good];
    if (files.length > FILES_PER_MESSAGE) problems.push(texts.tooMany(FILES_PER_MESSAGE));
    change({ files: files.slice(0, FILES_PER_MESSAGE) });
    if (problems.length > 0) onProblem(problems.join(' '));
  };
}
