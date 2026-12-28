import { useRef, useState } from 'react';
import type { Board, Task } from '../../../shared/board';
import { DecisionBanner } from '../../components/DecisionBanner';
import { useTexts } from '../../i18n/language';
import { BoardColumns } from './BoardColumns';
import type { BoardScreenProps } from './BoardScreen';
import styles from './BoardScreen.module.css';
import { TaskDetails } from './TaskDetails';

interface ReadyBoardProps {
  board: Board;
  onDecide: BoardScreenProps['onDecide'];
}

function countTasks({ tasks, archivedCount }: Board) {
  const done = tasks.filter((task) => task.status === 'done').length;
  const waiting = tasks.filter((task) => task.status === 'needs_you').length;
  return { done: archivedCount + done, left: tasks.length - done, waiting };
}

export function ReadyBoard({ board, onDecide }: ReadyBoardProps) {
  const texts = useTexts().board;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [openId, setOpenId] = useState<number>();
  const openTask = board.tasks.find((task) => task.id === openId);

  const decide = (task: Task, decision: 'approve' | 'changes') => {
    onDecide(task, decision);
    // The pressed button disappears, so keyboard users continue from the title.
    titleRef.current?.focus();
  };

  return (
    <>
      <div>
        <h1 ref={titleRef} tabIndex={-1} className={styles['title']}>
          {board.projectName}
        </h1>
        <p className={styles['summary']}>{texts.summary(countTasks(board))}</p>
      </div>
      {board.tasks.map(
        (task) =>
          task.status === 'needs_you' &&
          task.pendingAction && (
            <DecisionBanner
              key={task.id}
              action={task.pendingAction}
              origin={texts.doneBy(task.title, task.agent ?? 'Dalang')}
              onApprove={() => {
                decide(task, 'approve');
              }}
              onAskForChanges={() => {
                decide(task, 'changes');
              }}
            />
          ),
      )}
      <BoardColumns
        board={board}
        onOpen={(task) => {
          setOpenId(task.id);
        }}
      />
      {openTask && (
        <TaskDetails
          board={board}
          task={openTask}
          onClose={() => {
            setOpenId(undefined);
          }}
        />
      )}
    </>
  );
}
