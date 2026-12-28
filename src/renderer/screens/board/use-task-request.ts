import type { RefusalReason, Result } from '../../../shared/api';
import type { Task } from '../../../shared/board';
import { useNote, type Note } from '../../app/use-note';

/** What every control in the details of a task needs. */
export interface TaskControlProps {
  projectId: string;
  task: Task;
  onRefused: (reason: RefusalReason | undefined) => void;
  onClose: () => void;
}

/** Sends a request about a task. With a note, success closes the details and shows it. */
export function useTaskRequest({ onRefused, onClose }: TaskControlProps) {
  const showNote = useNote();
  return async (request: Promise<Result<null>>, note?: Note): Promise<void> => {
    const result = await request;
    onRefused(result.ok ? undefined : result.reason);
    if (!result.ok || !note) return;
    showNote(note);
    onClose();
  };
}
