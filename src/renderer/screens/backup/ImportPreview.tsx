import { useState } from 'react';
import type { BackupPreview, BackupProject, ImportChoice } from '../../../shared/backup';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { Segmented } from '../../components/Segmented';
import { useLanguage, useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';
import { formatMoment } from '../schedule/describe-plan';
import { ImportAccounts } from './ImportAccounts';
import { ImportProject } from './ImportProject';

interface ImportPreviewProps {
  preview: BackupPreview;
  onDone: () => void;
}

/** Shows exactly what an import changes, before it does. */
export function ImportPreview({ preview, onDone }: ImportPreviewProps) {
  const texts = useTexts();
  const { backup } = texts;
  const { language } = useLanguage();
  const showNote = useNote();
  const [mode, setMode] = useState<ImportChoice['mode']>('add');
  const [folders, setFolders] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [hasKeys, setHasKeys] = useState(false);

  const changesProjects = preview.projects.some(({ id, isNew, hasFolder, changes }) =>
    isNew ? hasFolder || folders[id] : mode === 'replace' && changes.length > 0,
  );
  const changesKeys =
    hasKeys && preview.accounts.some(({ state }) => mode === 'replace' || state !== 'has_key');
  const changesSomething = changesProjects || changesKeys;
  // What changes comes first, so it cannot be missed.
  const matters = ({ isNew, changes }: BackupProject) => Number(isNew || changes.length > 0);
  const projects = preview.projects.toSorted((a, b) => matters(b) - matters(a));
  const chooseFolder = async (id: string) => {
    const result = await window.dalang.chooseFolder();
    setError(result.ok ? '' : texts.refusals[result.reason]);
    if (result.ok && result.value) setFolders({ ...folders, [id]: result.value });
  };
  const confirm = async () => {
    const result = await window.dalang.importBackup({ mode, folders, hasKeys });
    if (!result.ok) {
      setError(texts.refusals[result.reason]);
      return;
    }
    showNote((next) => next.backup.imported);
    onDone();
  };
  return (
    <div className={styles['form']}>
      <p>{backup.made(preview.computer, formatMoment(preview.createdAt, language))}</p>
      <Segmented
        label={backup.mode}
        value={mode}
        onChange={setMode}
        options={(['add', 'replace'] as const).map((value) => ({
          value,
          text: backup.modes[value],
        }))}
      />
      <p>{backup.modeHelp[mode]}</p>
      {projects.map((project) => (
        <ImportProject
          key={project.id}
          project={project}
          mode={mode}
          folder={folders[project.id]}
          onChooseFolder={() => void chooseFolder(project.id)}
        />
      ))}
      <ImportAccounts
        accounts={preview.accounts}
        mode={mode}
        hasKeys={hasKeys}
        onChange={setHasKeys}
      />
      <p aria-live="polite">{error || (changesSomething ? '' : backup.nothing)}</p>
      <div className={styles['actions']}>
        <Button onClick={onDone}>{texts.close}</Button>
        <Button
          variant={mode === 'replace' ? 'danger' : 'primary'}
          disabled={!changesSomething}
          onClick={() => void confirm()}
        >
          {mode === 'replace' ? backup.confirmReplace : backup.confirm}
        </Button>
      </div>
    </div>
  );
}
