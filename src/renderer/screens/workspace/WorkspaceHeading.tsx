import type { Board, TaskStatus } from '../../../shared/board';
import type { Navigation } from '../../app/use-navigation';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import { NeedsYouBadge } from '../projects/NeedsYouBadge';
import styles from './WorkspaceHeading.module.css';

interface WorkspaceHeadingProps {
  board: Board;
  navigation: Navigation;
  onAddTask: () => void;
  onOpenProject: () => void;
  onOpenPermissions: () => void;
}

export function WorkspaceHeading(props: WorkspaceHeadingProps) {
  const { board, navigation, onAddTask, onOpenProject, onOpenPermissions } = props;
  const { isPanelOpen, setPanel, goTo } = navigation;
  const texts = useTexts();
  const isBoard = navigation.screen === 'board';
  const count = (status: TaskStatus) => board.tasks.filter((task) => task.status === status).length;
  const toggleText = isPanelOpen ? texts.workspace.hidePanel : texts.workspace.showPanel;

  return (
    <GlassPanel className={styles['heading']}>
      <div className={styles['words']}>
        <div className={styles['name']}>
          <h1 className={styles['title']}>{board.project.name}</h1>
          <button
            type="button"
            className={styles['change']}
            aria-haspopup="dialog"
            aria-label={texts.project.change}
            title={texts.project.change}
            onClick={onOpenProject}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="m5 19 1-4L16 5l3 3L9 18zM14 7l3 3" />
            </svg>
          </button>
        </div>
        <p className={styles['summary']}>
          {texts.board.summary({
            done: board.doneCount,
            left: board.tasks.length,
            waiting: count('needs_you'),
          })}
        </p>
      </div>
      <div className={styles['actions']}>
        {isBoard && (
          <Button
            onClick={() => {
              goTo('chat');
            }}
          >
            {texts.workspace.backToChat}
          </Button>
        )}
        <Button onClick={onOpenPermissions}>{texts.permissions.title}</Button>
        <Button
          className={styles['rules']}
          onClick={() => {
            goTo('rules');
          }}
        >
          {texts.rules.title}
          <NeedsYouBadge count={board.waitingSchedules} />
        </Button>
        {isBoard ? (
          <Button variant="primary" onClick={onAddTask}>
            {texts.board.addTask}
          </Button>
        ) : (
          <Button
            className={styles['toggle']}
            aria-label={toggleText}
            title={toggleText}
            onClick={() => {
              setPanel(!isPanelOpen);
            }}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path d="M4 5h16v14H4zM14.5 5v14" />
            </svg>
          </Button>
        )}
      </div>
    </GlassPanel>
  );
}
