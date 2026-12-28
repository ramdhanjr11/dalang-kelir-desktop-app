import type { Board, TaskStatus } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import { NeedsYouBadge } from '../projects/NeedsYouBadge';
import styles from './ProjectHeading.module.css';

interface ProjectHeadingProps {
  board: Board;
  /** Also in another project, because Stop all is for every project. */
  isAnyoneWorking: boolean;
  onAddTask: () => void;
  onOpenPermissions: () => void;
  onOpenRules: () => void;
}

export function ProjectHeading({
  board,
  isAnyoneWorking,
  onAddTask,
  onOpenPermissions,
  onOpenRules,
}: ProjectHeadingProps) {
  const texts = useTexts();
  const showNote = useNote();
  const count = (status: TaskStatus) => board.tasks.filter((task) => task.status === status).length;

  const stopAll = async () => {
    const result = await window.dalang.stopAll();
    showNote((all) => (result.ok ? all.board.stoppedAll : all.refusals[result.reason]));
  };

  return (
    <div className={styles['heading']}>
      <div>
        <h1 className={styles['title']}>{board.project.name}</h1>
        <p className={styles['summary']}>
          {texts.board.summary({
            done: board.doneCount,
            left: board.tasks.length,
            waiting: count('needs_you'),
          })}
        </p>
      </div>
      <div className={styles['actions']}>
        {isAnyoneWorking && (
          <Button variant="danger" onClick={() => void stopAll()}>
            {texts.board.stopAll}
          </Button>
        )}
        <Button onClick={onOpenPermissions}>{texts.permissions.title}</Button>
        <Button className={styles['rules']} onClick={onOpenRules}>
          {texts.rules.title}
          <NeedsYouBadge count={board.waitingSchedules} />
        </Button>
        <Button variant="primary" onClick={onAddTask}>
          {texts.board.addTask}
        </Button>
      </div>
    </div>
  );
}
