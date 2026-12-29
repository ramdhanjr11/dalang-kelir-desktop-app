import type { Board, Task } from '../../../shared/board';
import { shortcuts } from '../../app/shortcuts';
import type { Navigation } from '../../app/use-navigation';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { BoardColumns } from '../board/BoardColumns';
import { AgentTab } from './AgentTab';
import styles from './SidePanel.module.css';

interface SidePanelProps {
  board: Board;
  navigation: Navigation;
  onAddTask: () => void;
  onOpenTask: (task: Task) => void;
}

/** Stays in the page while it is hidden, so it can move in and out. */
export function SidePanel({ board, navigation, onAddTask, onOpenTask }: SidePanelProps) {
  const texts = useTexts();
  const { tab, isPanelOpen, openTab, openWork } = navigation;
  const active = board.tasks.filter(
    ({ agent, status }) => agent && (status === 'running' || status === 'needs_you'),
  );
  const taskId = navigation.taskId ?? active[0]?.id;

  return (
    <aside aria-label={texts.workspace.panel} inert={!isPanelOpen} className={styles['side']}>
      <GlassPanel className={styles['panel']}>
        <Segmented
          label={texts.workspace.panel}
          value={tab}
          onChange={(next) => {
            openTab(next);
          }}
          options={[
            { value: 'board', text: texts.board.name, keys: shortcuts.board },
            { value: 'agent', text: texts.workspace.agent, keys: shortcuts.agent },
            { value: 'changes', text: texts.work.changes, keys: shortcuts.changes },
          ]}
        />
        {tab === 'board' && (
          <div className={styles['body']}>
            <div className={styles['actions']}>
              <Button variant="primary" onClick={onAddTask}>
                {texts.board.addTask}
              </Button>
              <Button
                onClick={() => {
                  navigation.goTo('board');
                }}
              >
                {texts.workspace.fullBoard}
              </Button>
            </div>
            <BoardColumns isNarrow board={board} onOpen={onOpenTask} />
          </div>
        )}
        {tab !== 'board' && !taskId && <p className={styles['empty']}>{texts.workspace.nobody}</p>}
        {tab !== 'board' && taskId && (
          <AgentTab
            key={taskId}
            projectId={board.project.id}
            taskId={taskId}
            view={tab}
            active={active}
            onChoose={(next) => {
              openTab(tab, next);
            }}
            onOpenWork={() => {
              openWork(taskId);
            }}
          />
        )}
      </GlassPanel>
    </aside>
  );
}
