import type { BackupChange, BackupProject, ImportChoice } from '../../../shared/backup';
import { Button } from '../../components/Button';
import type { Texts } from '../../i18n/en';
import { useTexts } from '../../i18n/language';
import styles from './ImportProject.module.css';

interface ImportProjectProps {
  project: BackupProject;
  mode: ImportChoice['mode'];
  /** The folder that was chosen instead of the one in the backup. */
  folder: string | undefined;
  onChooseFolder: () => void;
}

function describeChange(change: BackupChange, { backup, permissions }: Texts): string {
  switch (change.kind) {
    case 'rules':
      return backup.rules;
    case 'permission': {
      const { kinds, levels } = permissions;
      const { action, from, to } = change;
      return backup.permission(kinds[action], levels[from], levels[to]);
    }
    case 'schedules':
      return backup.schedules(change.added, change.removed);
  }
}

export function ImportProject({ project, mode, folder, onChooseFolder }: ImportProjectProps) {
  const texts = useTexts();
  const { backup } = texts;
  const { name, isNew, hasFolder, changes } = project;
  const describeState = () => {
    if (isNew) return backup.isNew;
    if (changes.length === 0) return backup.same;
    return mode === 'replace' ? backup.replaced : backup.stays;
  };
  const needsFolder = isNew && !hasFolder;
  return (
    <section className={styles['project']} aria-label={name}>
      <h3>{name}</h3>
      <p>{describeState()}</p>
      {(isNew || mode === 'replace') && changes.length > 0 && (
        <ul>
          {changes.map((change) => {
            const text = describeChange(change, texts);
            return <li key={text}>{text}</li>;
          })}
        </ul>
      )}
      {isNew && <p className={styles['folder']}>{folder ?? project.folder}</p>}
      {needsFolder && !folder && <p className={styles['warning']}>{backup.noFolder}</p>}
      {needsFolder && (
        <Button aria-label={backup.chooseFolder(name)} onClick={onChooseFolder}>
          {texts.project.chooseFolder}
        </Button>
      )}
    </section>
  );
}
