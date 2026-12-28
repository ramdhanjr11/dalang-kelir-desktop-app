import { useState } from 'react';
import type { Board } from '../../../shared/board';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { ChatScreen } from '../chat/ChatScreen';
import { AddTaskDialog } from './AddTaskDialog';
import { BoardColumns } from './BoardColumns';
import { PendingDecision } from './PendingDecision';
import { PermissionsDialog } from './PermissionsDialog';
import { ProjectHeading } from './ProjectHeading';
import styles from './ReadyBoard.module.css';
import { TaskDetails } from './TaskDetails';

type OpenDialog = 'add' | 'permissions' | { taskId: string };

export interface BoardNavigation {
  view: 'chat' | 'board';
  onView: (view: 'chat' | 'board') => void;
  onOpenWork: (taskId: string) => void;
  onOpenRules: () => void;
  isAnyoneWorking: boolean;
}

export function ReadyBoard({
  board,
  view,
  onView,
  onOpenWork,
  onOpenRules,
  isAnyoneWorking,
}: { board: Board } & BoardNavigation) {
  const texts = useTexts();
  const [open, setOpen] = useState<OpenDialog>();
  const { id: projectId } = board.project;
  const close = () => {
    setOpen(undefined);
  };
  const openTask =
    typeof open === 'object' ? board.tasks.find(({ id }) => id === open.taskId) : undefined;
  const asking = board.tasks.find((task) => task.pendingAction);

  return (
    <>
      <ProjectHeading
        board={board}
        isAnyoneWorking={isAnyoneWorking}
        onOpenRules={onOpenRules}
        onAddTask={() => {
          setOpen('add');
        }}
        onOpenPermissions={() => {
          setOpen('permissions');
        }}
      />
      {asking?.pendingAction && (
        <PendingDecision
          key={asking.pendingAction.id}
          projectId={projectId}
          task={asking}
          action={asking.pendingAction}
        />
      )}
      <div className={styles['switch']}>
        <Segmented
          label={texts.chat.view}
          value={view}
          onChange={onView}
          options={[
            { value: 'chat', text: texts.chat.name },
            { value: 'board', text: texts.board.name },
          ]}
        />
      </div>
      {view === 'chat' ? (
        <ChatScreen projectId={projectId} />
      ) : (
        <BoardColumns
          board={board}
          onOpen={({ id }) => {
            setOpen({ taskId: id });
          }}
        />
      )}
      {open === 'add' && <AddTaskDialog projectId={projectId} onClose={close} />}
      {open === 'permissions' && <PermissionsDialog board={board} onClose={close} />}
      {openTask && (
        <TaskDetails
          board={board}
          task={openTask}
          onClose={close}
          onOpenWork={() => {
            onOpenWork(openTask.id);
          }}
        />
      )}
    </>
  );
}
