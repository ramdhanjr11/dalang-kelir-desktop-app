import { PINNED_LIMIT, type ProjectSummary } from '../../../shared/project';

/** The pinned projects. An open project that is not pinned borrows the last place. */
export function findShown(projects: ProjectSummary[], current: ProjectSummary): ProjectSummary[] {
  const pinned = projects.filter(({ isPinned }) => isPinned);
  return current.isPinned ? pinned : [...pinned.slice(0, PINNED_LIMIT - 1), current];
}
