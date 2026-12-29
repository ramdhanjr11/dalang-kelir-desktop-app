import type { Account } from '../../../shared/account';
import type { Project } from '../../../shared/board';

/** The names of the projects that may use this account. */
export const findUsers = ({ access }: Account, projects: Project[]): string[] =>
  projects
    .filter(({ id }) => access.some(({ projectId }) => projectId === id))
    .map(({ name }) => name);
