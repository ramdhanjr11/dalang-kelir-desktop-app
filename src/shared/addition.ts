import { z } from 'zod';

const taskRef = z.object({ projectId: z.string().min(1), taskId: z.string().min(1) });

/** Bringing finished work into the project. */
export const additionRequests = {
  getAddition: taskRef,
  /** The commit is what the user looked at. Anything newer is refused. */
  addToProject: taskRef.extend({ commit: z.string().min(1) }),
};

/** How the finished work of a task relates to the project folder. */
export type Addition =
  /** There is nothing to add, or not yet. */
  | { status: 'none' }
  | { status: 'ready'; commit: string; target: string }
  | { status: 'added' }
  /** The project changed the same places. */
  | { status: 'conflict'; branch: string; target: string; files: string[] }
  /** The project folder is not on a branch, so the work could get lost. */
  | { status: 'no_branch' };

export interface AdditionResponses {
  getAddition: Addition;
  /** The copy of the task stays if something in it is saved nowhere else, or if it is in use. */
  addToProject: { isCopyKept: boolean };
}

export const additionEvents = [
  z.object({
    type: z.literal('work.added'),
    version: z.literal(1),
    payload: z.object({ taskId: z.string().min(1), commit: z.string(), target: z.string() }),
  }),
] as const;
