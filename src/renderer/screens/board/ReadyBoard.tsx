import { useState } from 'react';
import type { Board } from '../../../shared/board';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import { AddTaskDialog } from './AddTaskDialog';
import { BoardColumns } from './BoardColumns';
import styles from './ReadyBoard.module.css';
import { TaskDetails } from './TaskDetails';

export function ReadyBoard({ board }: { board: Board }) {
  const texts = useTexts().board;
  const [openId, setOpenId] = useState<string>();
  const [isAdding, setIsAdding] = useState(false);
  const openTask = board.tasks.find((task) => task.id === openId);
  const waiting = board.tasks.filter((task) => task.status === 'needs_you').length;

  return (
    <>
      <div className={styles['heading']}>
        <div>
          <h1 className={styles['title']}>{board.project.name}</h1>
          <p className={styles['summary']}>
            {texts.summary({ done: board.doneCount, left: board.tasks.length, waiting })}
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => {
            setIsAdding(true);
          }}
        >
          {texts.addTask}
        </Button>
      </div>
      <BoardColumns
        board={board}
        onOpen={(task) => {
          setOpenId(task.id);
        }}
      />
      {isAdding && (
        <AddTaskDialog
          projectId={board.project.id}
          onClose={() => {
            setIsAdding(false);
          }}
        />
      )}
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
