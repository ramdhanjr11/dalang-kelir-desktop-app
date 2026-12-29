import { z } from 'zod';
import type { Project } from './board';
import { newProjectSchema } from './project';

const projectRef = z.object({ projectId: z.string().min(1) });
const taskRef = projectRef.extend({ taskId: z.string().min(1) });

export const taskWordsSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5_000),
});
export type TaskWords = z.infer<typeof taskWordsSchema>;

/** Corrects or puts away what was added before. */
export const editRequests = {
  editTask: taskRef.extend(taskWordsSchema.shape),
  removeTask: taskRef,
  restoreTask: taskRef,
  changeProject: projectRef.extend(newProjectSchema.pick({ name: true, folder: true }).shape),
  archiveProject: projectRef,
  bringBackProject: projectRef,
  listArchived: z.undefined(),
};

export interface EditResponses {
  editTask: null;
  removeTask: null;
  restoreTask: null;
  changeProject: null;
  archiveProject: null;
  bringBackProject: null;
  listArchived: Project[];
}
