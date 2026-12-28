import type { Board, Task } from '../../../shared/board';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { sourceText } from '../../components/source-text';
import { useTexts } from '../../i18n/language';
import { findBlocker } from './find-blocker';
import styles from './TaskDetails.module.css';

interface TaskDetailsProps {
  board: Board;
  task: Task;
  onClose: () => void;
}

export function TaskDetails({ board, task, onClose }: TaskDetailsProps) {
  const texts = useTexts();
  const { source } = task;
  const blocker = findBlocker(board, task);
  return (
    <Dialog title={task.title} onClose={onClose}>
      <p className={styles['description']}>{task.description}</p>
      <dl className={styles['facts']}>
        <dt>{texts.board.source}</dt>
        <dd>
          {source.kind === 'local'
            ? texts.board.foundBy(source.by)
            : texts.board.inRepository(sourceText(source, texts), source.repository)}
        </dd>
        <dt>{texts.board.priority}</dt>
        <dd>{texts.board.priorities[task.priority]}</dd>
        <dt>{texts.board.assignedTo}</dt>
        <dd>{task.agent ?? texts.board.noAgent}</dd>
      </dl>
      {blocker && <p className={styles['description']}>{texts.board.waitingFor(blocker.title)}</p>}
      <div>
        <Button onClick={onClose}>{texts.close}</Button>
      </div>
    </Dialog>
  );
}
