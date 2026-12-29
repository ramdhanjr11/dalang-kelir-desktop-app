import { useState } from 'react';
import type { Board, Task, TaskSource, TaskStatus } from '../../../shared/board';
import { useGlide } from '../../motion/use-glide';
import { Segmented } from '../../components/Segmented';
import { joinClasses } from '../../components/join-classes';
import { hostNames } from '../../components/source-text';
import { useTexts } from '../../i18n/language';
import { BoardColumn } from './BoardColumn';
import styles from './BoardColumns.module.css';
import { GetIssues } from './GetIssues';
import { findBlocker } from './find-blocker';

type SourceFilter = 'all' | TaskSource['kind'];

interface BoardColumnsProps {
  board: Board;
  onOpen: (task: Task) => void;
  isNarrow?: boolean;
}

export function BoardColumns({ board, onOpen, isNarrow = false }: BoardColumnsProps) {
  const texts = useTexts().board;
  const ref = useGlide();
  const [filter, setFilter] = useState<SourceFilter>('all');
  const withStatus = (status: TaskStatus) => board.tasks.filter((task) => task.status === status);
  const issues = withStatus('issue').filter(
    (task) => filter === 'all' || task.source.kind === filter,
  );
  const todos = withStatus('todo');
  const waiting = withStatus('needs_you');
  const running = withStatus('running');
  const shared = {
    onOpen,
    titleOfBlocker: (task: Task) => findBlocker(board, task)?.title,
  };

  const issueColumn = (
    <BoardColumn
      {...shared}
      status="issue"
      tasks={issues}
      countText={String(issues.length)}
      emptyText={filter === 'all' ? texts.noIssues : texts.noIssuesFromSource}
    >
      <Segmented<SourceFilter>
        label={texts.source}
        value={filter}
        onChange={setFilter}
        options={[
          { value: 'all', text: texts.allSources },
          { value: 'github', text: hostNames.github },
          { value: 'gitlab', text: hostNames.gitlab },
          { value: 'local', text: texts.local },
        ]}
      />
      <GetIssues projectId={board.project.id} />
    </BoardColumn>
  );
  const todoColumn = (
    <BoardColumn
      {...shared}
      status="todo"
      tasks={todos}
      countText={String(todos.length)}
      emptyText={texts.noTodos}
    />
  );
  const runningColumn = (
    <BoardColumn
      {...shared}
      status="running"
      tasks={[...waiting, ...running]}
      countText={texts.runningCount(running.length, board.agentLimit)}
      emptyText={texts.noRunning}
    />
  );

  return (
    <div ref={ref} className={joinClasses(styles['columns'], isNarrow ? styles['narrow'] : '')}>
      {isNarrow ? (
        // One below the other, with what moves right now first.
        <>
          {runningColumn}
          {todoColumn}
          {issueColumn}
        </>
      ) : (
        <>
          {issueColumn}
          {todoColumn}
          {runningColumn}
        </>
      )}
    </div>
  );
}
