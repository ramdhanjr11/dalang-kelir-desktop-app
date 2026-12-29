import type { BoardService, TaskRef } from '../../board';
import type { AppTool } from '../agent-provider';
import { createTaskTools } from '../tools/task-tools';
import type { AgentRecord } from './record-stop';

interface RunToolOptions {
  ref: TaskRef;
  agent: string;
  board: BoardService;
  record: (event: AgentRecord) => void;
  onAsk: (question: string) => void;
  onFinish: (summary: string) => void;
}

/** What an agent can tell about its task, saved for the board and the report. */
export function createRunTools(options: RunToolOptions): AppTool[] {
  const { ref, agent, board, record, onAsk, onFinish } = options;
  const { projectId, taskId } = ref;
  return createTaskTools({
    plan: (steps) => {
      record({ type: 'agent.planned', payload: { taskId, steps } });
    },
    progress: (done, total) => {
      record({ type: 'agent.progressed', payload: { taskId, done, total } });
    },
    problem: (title, description) => {
      board.add(projectId, {
        title,
        description,
        status: 'issue',
        priority: 'medium',
        source: { kind: 'local', by: agent },
      });
    },
    ask: (question, answers) => {
      onAsk(question);
      if (answers.length > 0)
        record({ type: 'agent.asked', payload: { taskId, options: answers } });
    },
    finish: ({ summary, did, result }) => {
      onFinish(summary);
      record({ type: 'agent.reported', payload: { taskId, did, result } });
    },
  });
}
