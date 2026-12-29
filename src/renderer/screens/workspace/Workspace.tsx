import { useState } from 'react';
import type { Board, Task } from '../../../shared/board';
import type { Navigation } from '../../app/use-navigation';
import { joinClasses } from '../../components/join-classes';
import { AddTaskDialog, type TaskDraft } from '../board/AddTaskDialog';
import { BoardColumns } from '../board/BoardColumns';
import { FinishedTasks } from '../board/FinishedTasks';
import { PendingDecision } from '../board/PendingDecision';
import { PermissionsDialog } from '../board/PermissionsDialog';
import { TaskDetails } from '../board/TaskDetails';
import { ChatScreen } from '../chat/ChatScreen';
import { ProjectDialog } from '../projects/ProjectDialog';
import { SidePanel } from './SidePanel';
import styles from './Workspace.module.css';
import { WorkspaceHeading } from './WorkspaceHeading';

type OpenDialog = 'permissions' | 'project' | { draft: TaskDraft | undefined } | { taskId: string };

interface WorkspaceProps {
  board: Board;
  navigation: Navigation;
}

/** The chat with the work next to it, or the board in full width. */
export function Workspace({ board, navigation }: WorkspaceProps) {
  const [open, setOpen] = useState<OpenDialog>();
  const { id: projectId } = board.project;
  const isBoard = navigation.screen === 'board';
  const close = () => {
    setOpen(undefined);
  };
  const addTask = (draft?: TaskDraft) => {
    setOpen({ draft });
  };
  const openTask = ({ id }: Task) => {
    setOpen({ taskId: id });
  };
  const shown =
    typeof open === 'object' && 'taskId' in open
      ? board.tasks.find(({ id }) => id === open.taskId)
      : undefined;
  const asking = board.tasks.find((task) => task.pendingAction);
  const isWide = isBoard || !navigation.isPanelOpen;

  return (
    <div className={joinClasses(styles['workspace'], isWide ? styles['wide'] : undefined)}>
      <div className={styles['middle']}>
        <WorkspaceHeading
          board={board}
          navigation={navigation}
          onAddTask={() => {
            addTask();
          }}
          onOpenProject={() => {
            setOpen('project');
          }}
          onOpenPermissions={() => {
            setOpen('permissions');
          }}
        />
        {/* Only the computer with the agents can answer them. */}
        {!board.elsewhere && asking?.pendingAction && (
          <PendingDecision
            key={asking.pendingAction.id}
            projectId={projectId}
            task={asking}
            action={asking.pendingAction}
          />
        )}
        {isBoard ? (
          <div className={styles['board']}>
            <BoardColumns board={board} onOpen={openTask} />
            <FinishedTasks
              projectId={projectId}
              count={board.doneCount}
              onOpen={navigation.openWork}
            />
          </div>
        ) : (
          <ChatScreen
            project={board.project}
            elsewhere={board.elsewhere}
            actions={{ goTo: navigation.goTo, addTask }}
          />
        )}
      </div>
      {!isBoard && (
        <SidePanel
          board={board}
          navigation={navigation}
          onAddTask={() => {
            addTask();
          }}
          onOpenTask={openTask}
        />
      )}
      {typeof open === 'object' && 'draft' in open && (
        <AddTaskDialog projectId={projectId} draft={open.draft} onClose={close} />
      )}
      {open === 'project' && <ProjectDialog board={board} onClose={close} />}
      {open === 'permissions' && <PermissionsDialog board={board} onClose={close} />}
      {shown && (
        <TaskDetails
          board={board}
          task={shown}
          onClose={close}
          onOpenWork={() => {
            navigation.openWork(shown.id);
          }}
        />
      )}
    </div>
  );
}
