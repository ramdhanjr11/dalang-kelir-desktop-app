import { z } from 'zod';
import { prioritySchema } from '../../../shared/board';
import { Refusal } from '../../refusal';
import type { BoardService } from '../board';
import type { AppTool } from './agent-provider';
import { AGENT_LIMIT, type Supervisor } from './supervisor';
import { defineAppTool } from './task-tools';

interface DalangToolOptions {
  projectId: string;
  board: BoardService;
  supervisor: Supervisor;
  onStarted: (taskId: string) => void;
}

const newTask = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5_000).describe('Everything an agent needs to know.'),
  kind: z
    .enum(['issue', 'todo'])
    .describe('issue: a problem or idea to look at first. todo: work the user asked for.'),
  priority: prioritySchema,
  waits_for: z.string().optional().describe('The id of a task that must be done first.'),
});

const refusals: Partial<Record<Refusal['reason'], string>> = {
  not_allowed: 'This is not possible with the current status. Read the board again.',
  not_found: 'There is no task with this id. Read the board again.',
  waits_for_other: 'This task waits for another one that is not done yet.',
  limit_reached: `All ${String(AGENT_LIMIT)} places for agents are taken. It has to wait.`,
  no_repository:
    'Agents need a Git repository with at least one commit in the project folder. Tell the user.',
};

/** Lets the AI read an expected refusal as an answer. */
async function answer(run: () => string | Promise<string>): Promise<string> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof Refusal) return `Refused. ${refusals[error.reason] ?? error.reason}`;
    throw error;
  }
}

const taskId = z.string().min(1);

/** What Dalang can do: organise the board and direct agents, always within the same rules. */
export function createDalangTools(options: DalangToolOptions): AppTool[] {
  return [...createCardTools(options), ...createAgentTools(options)];
}

function createCardTools({ projectId, board }: DalangToolOptions): AppTool[] {
  return [
    defineAppTool({
      name: 'read_board',
      description: 'Read every unfinished task with its id, status, agent and progress.',
      input: {},
      run: () => JSON.stringify(board.read(projectId)),
    }),
    defineAppTool({
      name: 'add_task',
      description: 'Add one card to the board. Returns its id.',
      input: newTask.shape,
      run: ({ kind, waits_for: waitsFor, ...task }) =>
        answer(() =>
          board.add(projectId, {
            ...task,
            status: kind,
            source: { kind: 'local', by: 'Dalang' },
            ...(waitsFor && { waitsFor }),
          }),
        ),
    }),
  ];
}

function createAgentTools(options: DalangToolOptions): AppTool[] {
  const { projectId, board, supervisor, onStarted } = options;
  return [
    defineAppTool({
      name: 'start_task',
      description: 'Let an agent work on a todo, or go on with a paused one.',
      input: { task_id: taskId, message: z.string().max(5_000).optional() },
      run: ({ task_id: id, message }) =>
        answer(async () => {
          await supervisor.start({ projectId, taskId: id }, message);
          onStarted(id);
          return `Started. The agent is ${board.get({ projectId, taskId: id }).agent ?? ''}.`;
        }),
    }),
    defineAppTool({
      name: 'pause_task',
      description: 'Pause the agent of a running task. Its progress is kept.',
      input: { task_id: taskId },
      run: ({ task_id: id }) =>
        answer(async () => {
          await supervisor.pause({ projectId, taskId: id });
          return 'Paused.';
        }),
    }),
  ];
}
