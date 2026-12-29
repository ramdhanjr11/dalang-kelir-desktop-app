import { useState } from 'react';
import type { RefusalReason } from '../../../shared/api';
import type { Board, Task } from '../../../shared/board';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import { findIssuePage, hostNames, sourceText } from '../../components/source-text';
import { useTexts } from '../../i18n/language';
import { AnswerForm } from './AnswerForm';
import { EditActions } from './EditActions';
import { EditTaskDialog } from './EditTaskDialog';
import { findBlocker } from './find-blocker';
import { TaskActions } from './TaskActions';
import { StopReport } from './StopReport';
import styles from './TaskDetails.module.css';

interface TaskDetailsProps {
  board: Board;
  task: Task;
  onClose: () => void;
  onOpenWork: () => void;
}

export function TaskDetails({ board, task, onClose, onOpenWork }: TaskDetailsProps) {
  const texts = useTexts();
  const [refusal, setRefusal] = useState<RefusalReason>();
  const [isEditing, setIsEditing] = useState(false);
  const { source } = task;
  const blocker = findBlocker(board, task);

  const shared = { projectId: board.project.id, task, onRefused: setRefusal, onClose };

  if (isEditing) {
    return <EditTaskDialog projectId={board.project.id} task={task} onClose={onClose} />;
  }
  const describeSource = () => {
    if (source.kind !== 'local') {
      return texts.board.inRepository(sourceText(source, texts), source.repository);
    }
    return source.by === 'you' ? texts.board.addedByYou : texts.board.foundBy(source.by);
  };

  return (
    <Dialog title={task.title} onClose={onClose}>
      {task.description && <p className={styles['text']}>{task.description}</p>}
      <dl className={styles['facts']}>
        <dt>{texts.board.source}</dt>
        <dd className={styles['source']}>
          {describeSource()}
          {source.kind !== 'local' && (
            <Button onClick={() => void window.dalang.openLink({ url: findIssuePage(source) })}>
              {texts.board.openIssue(hostNames[source.kind])}
            </Button>
          )}
        </dd>
        <dt>{texts.board.assignedTo}</dt>
        <dd>{task.agent ?? texts.board.noAgent}</dd>
      </dl>
      {task.stop && <StopReport stop={task.stop} />}
      {blocker && <p className={styles['text']}>{texts.board.waitingFor(blocker.title)}</p>}
      {task.stop?.reason === 'asked' && <AnswerForm {...shared} />}
      <EditActions
        {...shared}
        onEdit={() => {
          setIsEditing(true);
        }}
      />
      <TaskActions {...shared} isBlocked={blocker !== undefined} onOpenWork={onOpenWork} />
      <p className={styles['error']} aria-live="polite">
        {refusal && texts.refusals[refusal]}
      </p>
    </Dialog>
  );
}
