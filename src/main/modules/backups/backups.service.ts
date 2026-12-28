import {
  backupSchema,
  type Backup,
  type BackupPreview,
  type ImportChoice,
  type ProjectSettings,
} from '../../../shared/backup';
import type { Project } from '../../../shared/board';
import { actionKindSchema } from '../../../shared/permission';
import { decryptText, encryptText } from '../../platform/encrypt-text';
import { Refusal } from '../../refusal';
import type { ProjectService } from '../projects';
import type { RulesService } from '../rules';
import type { Schedules } from '../schedules';
import type { PermissionService } from '../vault';
import { compareSettings, findMissing } from './compare-settings';

interface BackupDependencies {
  projects: ProjectService;
  rules: RulesService;
  permissions: PermissionService;
  schedules: Schedules;
  isFolder: (path: string) => boolean;
  /** The name of this computer. */
  computer: string;
}

type SavedProject = Backup['projects'][number];

function parseBackup(text: string): Backup {
  try {
    return backupSchema.parse(JSON.parse(text));
  } catch {
    throw new Refusal('not_a_backup');
  }
}

/** Copies the settings of all projects to an encrypted file and back. It never holds a key. */
export class Backups {
  readonly #dependencies: BackupDependencies;
  #file: string | undefined;
  #opened: Backup | undefined;

  constructor(dependencies: BackupDependencies) {
    this.#dependencies = dependencies;
  }

  write(password: string): Promise<string> {
    const { projects, computer } = this.#dependencies;
    const backup: Backup = {
      version: 1,
      createdAt: new Date().toISOString(),
      computer,
      projects: projects.list().map((project) => ({ ...project, ...this.#read(project.id) })),
    };
    return encryptText(JSON.stringify(backup), password);
  }

  /** Keeps a chosen file until its password is given. */
  choose(file: string): void {
    this.#file = file;
    this.#opened = undefined;
  }

  /** Nothing changes yet. */
  async open(password: string): Promise<BackupPreview> {
    if (this.#file === undefined) throw new Refusal('not_found');
    const backup = parseBackup(await decryptText(this.#file, password));
    this.#opened = backup;
    const { createdAt, computer, projects } = backup;
    return { createdAt, computer, projects: projects.map((saved) => this.#describe(saved)) };
  }

  /** New projects without a folder on this computer are left out. */
  import({ mode, folders }: ImportChoice): void {
    if (!this.#opened) throw new Refusal('not_found');
    const { projects, isFolder } = this.#dependencies;
    // Checked first, so a wrong folder changes nothing at all.
    if (!Object.values(folders).every(isFolder)) throw new Refusal('folder_missing');
    for (const saved of this.#opened.projects) {
      const existing = this.#find(saved);
      if (existing) {
        if (mode === 'replace') this.#replace(existing.id, saved);
        continue;
      }
      const folder = folders[saved.id] ?? saved.folder;
      if (!isFolder(folder)) continue;
      this.#replace(projects.add({ id: saved.id, name: saved.name, folder }).id, saved);
    }
    this.#file = undefined;
    this.#opened = undefined;
  }

  #find({ id, name }: SavedProject): Project | undefined {
    const projects = this.#dependencies.projects.list();
    return (
      projects.find((project) => project.id === id) ??
      projects.find((project) => project.name.toLowerCase() === name.toLowerCase())
    );
  }

  #describe(saved: SavedProject): BackupPreview['projects'][number] {
    const { id, name, folder } = saved;
    const existing = this.#find(saved);
    return {
      id,
      name,
      folder,
      isNew: !existing,
      hasFolder: this.#dependencies.isFolder(folder),
      // Without a project of that id, this reads what a new project starts with.
      changes: compareSettings(this.#read(existing?.id ?? id), saved),
    };
  }

  #read(projectId: string): ProjectSettings {
    const { rules, permissions, schedules } = this.#dependencies;
    return {
      rules: rules.read(projectId),
      permissions: permissions.read(projectId),
      repeats: schedules
        .read(projectId)
        .flatMap(({ plan }) => (plan.kind === 'repeat' ? [plan] : [])),
    };
  }

  #replace(projectId: string, next: ProjectSettings): void {
    const { rules, permissions, schedules } = this.#dependencies;
    const current = this.#read(projectId);
    const changes = compareSettings(current, next);
    if (changes.some(({ kind }) => kind === 'rules')) rules.set(projectId, next.rules);
    for (const action of actionKindSchema.options) {
      const level = next.permissions[action];
      if (current.permissions[action] !== level) permissions.set(projectId, action, level);
    }
    const gone = findMissing(current.repeats, next.repeats);
    for (const { id, plan } of schedules.read(projectId)) {
      if (plan.kind === 'repeat' && findMissing([plan], gone).length === 0) {
        schedules.remove(projectId, id);
      }
    }
    findMissing(next.repeats, current.repeats).forEach((plan) => {
      schedules.add(projectId, plan);
    });
  }
}
