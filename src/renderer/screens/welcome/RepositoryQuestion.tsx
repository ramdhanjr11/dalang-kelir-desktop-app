import type { NewProject } from '../../../shared/project';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './ProjectForm.module.css';

interface RepositoryQuestionProps {
  onAnswer: (repository: NewProject['repository']) => void;
}

export function RepositoryQuestion({ onAnswer }: RepositoryQuestionProps) {
  const texts = useTexts().project;
  return (
    <div className={styles['question']} role="alert">
      <p>{texts.noRepository}</p>
      <p>{texts.repositoryHelp}</p>
      <div className={styles['answers']}>
        <Button
          onClick={() => {
            onAnswer('none');
          }}
        >
          {texts.noRepositoryNow}
        </Button>
        <Button
          variant="primary"
          onClick={() => {
            onAnswer('create');
          }}
        >
          {texts.createRepository}
        </Button>
      </div>
    </div>
  );
}
