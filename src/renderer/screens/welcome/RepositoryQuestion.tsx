import { useState } from 'react';
import type { NewProject } from '../../../shared/project';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './ProjectForm.module.css';

interface RepositoryQuestionProps {
  onAnswer: (repository: NewProject['repository']) => Promise<void>;
}

export function RepositoryQuestion({ onAnswer }: RepositoryQuestionProps) {
  const texts = useTexts().project;
  const [isCreating, setIsCreating] = useState(false);

  const create = async () => {
    setIsCreating(true);
    await onAnswer('create');
    setIsCreating(false);
  };

  return (
    <div className={styles['question']} role="alert">
      <p>{texts.noRepository}</p>
      <p>{texts.repositoryHelp}</p>
      <p aria-live="polite">{isCreating && texts.creatingHelp}</p>
      <div className={styles['answers']}>
        <Button disabled={isCreating} onClick={() => void onAnswer('none')}>
          {texts.noRepositoryNow}
        </Button>
        <Button variant="primary" disabled={isCreating} onClick={() => void create()}>
          {isCreating ? texts.creatingRepository : texts.createRepository}
        </Button>
      </div>
    </div>
  );
}
