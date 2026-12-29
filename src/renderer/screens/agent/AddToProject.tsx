import { useState } from 'react';
import type { Addition } from '../../../shared/addition';
import { reportWith, useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './AddToProject.module.css';

interface AddToProjectProps {
  projectId: string;
  taskId: string;
  addition: Addition;
  /** The work is newer than what is on screen. */
  onOutdated: () => void;
}

/** The next step for finished work: into the project, or why that is not possible. */
export function AddToProject({ projectId, taskId, addition, onOutdated }: AddToProjectProps) {
  const texts = useTexts().addition;
  const showNote = useNote();
  const [isAdding, setIsAdding] = useState(false);
  if (addition.status === 'none') return null;
  if (addition.status === 'added') return <p className={styles['text']}>{texts.added}</p>;
  if (addition.status === 'no_branch') return <p className={styles['text']}>{texts.noBranch}</p>;
  if (addition.status === 'conflict') {
    const { branch, target, files } = addition;
    return (
      <section aria-label={texts.conflict} className={styles['conflict']}>
        <h3 className={styles['title']}>{texts.conflict}</h3>
        <p className={styles['text']}>{texts.conflictHelp(target)}</p>
        <ul className={styles['files']}>
          {files.map((path) => (
            <li key={path}>
              <code>{path}</code>
            </li>
          ))}
        </ul>
        <p className={styles['text']}>{texts.conflictNext}</p>
        <code className={styles['command']}>git merge {branch}</code>
      </section>
    );
  }
  const { commit, target } = addition;
  const add = async () => {
    setIsAdding(true);
    const result = await window.dalang.addToProject({ projectId, taskId, commit });
    setIsAdding(false);
    const isCopyKept = result.ok && result.value.isCopyKept;
    reportWith(showNote)(result, ({ addition: all }) =>
      isCopyKept ? all.doneWithCopy(target) : all.done(target),
    );
    onOutdated();
  };
  return (
    <div className={styles['ready']}>
      <p className={styles['text']}>{texts.help(target)}</p>
      <Button variant="primary" disabled={isAdding} onClick={() => void add()}>
        {isAdding ? texts.adding : texts.add}
      </Button>
    </div>
  );
}
