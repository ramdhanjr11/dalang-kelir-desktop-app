import { useState } from 'react';
import type { Board, TaskStatus } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import { AddTaskDialog } from './AddTaskDialog';
import { BoardColumns } from './BoardColumns';
import styles from './ReadyBoard.module.css';
import { TaskDetails } from './TaskDetails';

export function ReadyBoard({ board }: { board: Board }) {
  const texts = useTexts().board;
  const showNote = useNote();
  const [openId, setOpenId] = useState<string>();
  const [isAdding, setIsAdding] = useState(false);
  const openTask = board.tasks.find((task) => task.id === openId);
  const count = (status: TaskStatus) => board.tasks.filter((task) => task.status === status).length;

  const stopAll = async () => {
    const result = await window.dalang.stopAll();
    showNote((all) => (result.ok ? all.board.stoppedAll : all.refusals[result.reason]));
  };

  return (
    <>
      <div className={styles['heading']}>
        <div>
          <h1 className={styles['title']}>{board.project.name}</h1>
          <p className={styles['summary']}>
            {texts.summary({
              done: board.doneCount,
              left: board.tasks.length,
              waiting: count('needs_you'),
            })}
          </p>
        </div>
        <div className={styles['actions']}>
          {count('running') > 0 && (
            <Button variant="danger" onClick={() => void stopAll()}>
              {texts.stopAll}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => {
              setIsAdding(true);
            }}
          >
            {texts.addTask}
          </Button>
        </div>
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
