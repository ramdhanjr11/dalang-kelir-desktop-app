import { useCallback, useState } from 'react';
import { useLoaded } from '../../app/use-loaded';
import { LoadMessage } from '../../components/LoadMessage';
import { useTexts } from '../../i18n/language';
import { AddToProject } from './AddToProject';
import styles from './ChangesView.module.css';
import { FileChangeView } from './FileChangeView';

interface ChangesViewProps {
  projectId: string;
  taskId: string;
}

export function ChangesView({ projectId, taskId }: ChangesViewProps) {
  const texts = useTexts().work;
  const [chosen, setChosen] = useState<string>();
  const load = useCallback(
    () => window.dalang.listChanges({ projectId, taskId }),
    [projectId, taskId],
  );
  const { state, refresh } = useLoaded(load);
  const loadAddition = useCallback(
    () => window.dalang.getAddition({ projectId, taskId }),
    [projectId, taskId],
  );
  const { state: next, refresh: refreshNext } = useLoaded(loadAddition);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const files = state.value;
  const addition = next.status === 'ready' && (
    <AddToProject
      projectId={projectId}
      taskId={taskId}
      addition={next.value}
      onOutdated={() => {
        refresh();
        refreshNext();
      }}
    />
  );
  // Compared with the project, nothing is different any more.
  if (next.status === 'ready' && next.value.status === 'added') return addition;
  // The chosen file may have been changed back in the meantime.
  const open = files.find(({ path }) => path === chosen) ?? files[0];
  if (!open) return <p className={styles['empty']}>{texts.noChanges}</p>;

  return (
    <>
      {addition}
      <div role="group" aria-label={texts.files} className={styles['files']}>
        {files.map(({ path, added, removed }) => (
          <button
            key={path}
            type="button"
            className={styles['file']}
            aria-pressed={path === open.path}
            onClick={() => {
              setChosen(path);
            }}
          >
            <code>{path}</code>
            <span className="visually-hidden">{texts.lineCount(added, removed)}</span>
            <span aria-hidden="true" className={styles['added']}>
              +{added}
            </span>
            <span aria-hidden="true" className={styles['removed']}>
              -{removed}
            </span>
          </button>
        ))}
      </div>
      <FileChangeView key={open.path} projectId={projectId} taskId={taskId} path={open.path} />
    </>
  );
}
