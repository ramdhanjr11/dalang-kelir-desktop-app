import type { AgentStop } from '../../../../shared/agent';
import type { TaskRef } from '../../board';
import type { RunDependencies } from './agent-run';
import { branchOf } from '../git/workspaces.adapter';

/** Commits the work of an agent. If that fails, the task has not finished. */
export async function saveWork(
  { board, workspaces }: Pick<RunDependencies, 'board' | 'workspaces'>,
  { ref, folder, stop }: { ref: TaskRef; folder: string; stop: AgentStop },
): Promise<AgentStop> {
  try {
    await workspaces.save(folder, board.get(ref).title);
    return stop;
  } catch (error) {
    const detail = `The work could not be committed to ${branchOf(ref.taskId)}. ${String(error)}`;
    return { reason: 'failed', failure: 'stopped_unexpectedly', detail };
  }
}
