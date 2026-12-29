import { useEffect, useRef } from 'react';
import type { ProjectSummary } from '../../shared/project';
import type { ShowNote } from './use-note';

interface WaitingNotesOptions {
  /** Missing while they are still loading. */
  projects: ProjectSummary[] | undefined;
  show: ShowNote;
  closeTask: (taskId: string) => void;
  /** True for a task that the user is looking at. */
  isInSight: (taskId: string) => boolean;
}

function findWaiting(projects: ProjectSummary[]) {
  return projects.flatMap(({ id: projectId, activeTasks }) =>
    activeTasks.filter(({ needsYou }) => needsYou).map((task) => ({ ...task, projectId })),
  );
}

/** Tells about an agent when it starts to wait for the user, until it no longer does. */
export function useWaitingNotes({ projects, show, closeTask, isInSight }: WaitingNotesOptions) {
  const known = useRef<Set<string>>(undefined);
  useEffect(() => {
    if (!projects) return;
    const waiting = findWaiting(projects);
    // What already waited when the app opened is in the Inbox. It is not news.
    const before = known.current ?? new Set(waiting.map(({ id }) => id));
    known.current = new Set(waiting.map(({ id }) => id));
    for (const { id, agent, title, projectId } of waiting) {
      if (before.has(id) || isInSight(id)) continue;
      show(({ note }) => note.needsYou(agent, title), {
        kind: 'ask',
        task: { projectId, taskId: id },
      });
    }
    const seen = waiting.filter(({ id }) => isInSight(id)).map(({ id }) => id);
    for (const id of before) if (!known.current.has(id) || seen.includes(id)) closeTask(id);
  }, [projects, show, closeTask, isInSight]);
}
