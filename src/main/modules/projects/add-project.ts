import type { Project } from '../../../shared/board';
import type { NewProject } from '../../../shared/project';
import type { Repositories } from '../../platform/repository';
import { Refusal } from '../../refusal';
import type { ProjectService } from './projects.service';

/** Agents need a repository, so the user hears about a missing one now and not at the first task. */
export async function addProject(
  { projects, repositories }: { projects: ProjectService; repositories: Repositories },
  { repository, ...project }: NewProject,
): Promise<Project> {
  projects.checkNew(project);
  if (repository === 'create') await repositories.create(project.folder);
  if (!repository && !(await repositories.exists(project.folder))) {
    throw new Refusal('no_repository');
  }
  return projects.add(project);
}
