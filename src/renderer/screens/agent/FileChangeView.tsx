import { useCallback } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import { CodeLines } from './CodeLines';

interface FileChangeViewProps {
  projectId: string;
  taskId: string;
  path: string;
}

export function FileChangeView({ projectId, taskId, path }: FileChangeViewProps) {
  const texts = useTexts().work;
  const load = useCallback(
    () => window.dalang.readChange({ projectId, taskId, path }),
    [projectId, taskId, path],
  );
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const { lines, isCut } = state.value;
  if (lines.length === 0) return <p>{texts.notText}</p>;
  return (
    <>
      <CodeLines label={texts.changesIn(path)} lines={lines} />
      {isCut && <p>{texts.cutChange}</p>}
    </>
  );
}
