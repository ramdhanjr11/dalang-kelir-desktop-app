import { useState } from 'react';
import type { ProjectSummary } from '../../../shared/project';
import { projectShortcut } from '../../app/shortcuts';
import { Dialog } from '../../components/Dialog';
import { Keys } from '../../components/Keys';
import { useTexts } from '../../i18n/language';
import { ProjectForm } from '../welcome/ProjectForm';
import { AgentButton } from './AgentButton';
import { useArchived } from './ArchivedProjects';
import { findShown } from './find-shown';
import { NeedsYouBadge } from './NeedsYouBadge';
import { ProjectPicker } from './ProjectPicker';
import styles from './ProjectList.module.css';

interface ProjectListProps {
  projects: ProjectSummary[];
  current: ProjectSummary;
  /** False while a screen about every project is open. */
  isCurrentOpen: boolean;
  /** With a task, its agent is shown too. */
  onOpen: (projectId: string, taskId?: string) => void;
}

export function ProjectList({ projects, current, isCurrentOpen, onOpen }: ProjectListProps) {
  const texts = useTexts().project;
  const [dialog, setDialog] = useState<'all' | 'add'>();
  const hasArchived = useArchived().length > 0;
  const shown = findShown(projects, current);
  const hidden = projects.filter((project) => !shown.includes(project));
  const close = () => {
    setDialog(undefined);
  };
  const openProject = (projectId: string) => {
    close();
    onOpen(projectId);
  };

  return (
    <nav aria-label={texts.list} className={styles['list']}>
      <h2 className={styles['title']}>{texts.list}</h2>
      {shown.map(({ id, name, needsYou, activeTasks }, index) => (
        <div key={id} className={styles['project']}>
          <button
            type="button"
            title={name}
            className={styles['open']}
            aria-keyshortcuts={`Control+${String(index + 1)}`}
            aria-current={isCurrentOpen && id === current.id ? 'page' : undefined}
            onClick={() => {
              onOpen(id);
            }}
          >
            <span className={styles['name']}>{name}</span>
            <NeedsYouBadge count={needsYou} />
            <Keys>{projectShortcut(index)}</Keys>
          </button>
          {activeTasks.map((task) => (
            <AgentButton
              key={task.id}
              task={task}
              onOpen={() => {
                onOpen(id, task.id);
              }}
            />
          ))}
        </div>
      ))}
      {(projects.length > 1 || hasArchived) && (
        <button
          type="button"
          className={styles['open']}
          aria-haspopup="dialog"
          onClick={() => {
            setDialog('all');
          }}
        >
          {texts.all(projects.length)}
          <NeedsYouBadge count={hidden.filter(({ needsYou }) => needsYou > 0).length} />
        </button>
      )}
      <button
        type="button"
        className={styles['add']}
        aria-haspopup="dialog"
        onClick={() => {
          setDialog('add');
        }}
      >
        <span aria-hidden="true">+</span> {texts.add}
      </button>
      {dialog === 'all' && (
        <ProjectPicker projects={projects} onOpen={openProject} onClose={close} />
      )}
      {dialog === 'add' && (
        <Dialog title={texts.add} onClose={close}>
          <p className={styles['help']}>{texts.help}</p>
          <ProjectForm onCreated={openProject} />
        </Dialog>
      )}
    </nav>
  );
}
