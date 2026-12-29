import type { TaskItem } from '../../../shared/inbox';
import { useHeldAnswer } from '../../app/use-held-answer';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './InboxDetail.module.css';

export function IdeaAnswer({ item }: { item: TaskItem }) {
  const { inbox, board } = useTexts();
  const { hold } = useHeldAnswer();
  const { project, task } = item;
  const approve = () => {
    hold({
      itemId: item.id,
      title: task.title,
      send: () => window.dalang.approveIssue({ projectId: project.id, taskId: task.id }),
      note: (texts) => texts.board.movedToTodo(task.title),
    });
  };
  return (
    <>
      <p className={styles['text']}>{task.description || inbox.noDescription}</p>
      <p className={styles['soft']}>{inbox.ideaHelp}</p>
      <Button variant="primary" className={styles['open']} onClick={approve}>
        {board.moveToTodo}
      </Button>
    </>
  );
}
