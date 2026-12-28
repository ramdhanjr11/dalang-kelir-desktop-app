import { useState } from 'react';
import type { ProjectSummary } from '../../../shared/project';
import { Dialog } from '../../components/Dialog';
import { useTexts } from '../../i18n/language';
import { ProjectForm } from '../welcome/ProjectForm';
import { findTabs } from './find-tabs';
import { NeedsYouBadge } from './NeedsYouBadge';
import { ProjectPicker } from './ProjectPicker';
import styles from './ProjectTabs.module.css';

interface ProjectTabsProps {
  projects: ProjectSummary[];
  current: ProjectSummary;
  onOpen: (projectId: string) => void;
}

export function ProjectTabs({ projects, current, onOpen }: ProjectTabsProps) {
  const texts = useTexts().project;
  const [dialog, setDialog] = useState<'all' | 'add'>();
  const tabs = findTabs(projects, current);
  const hidden = projects.filter((project) => !tabs.includes(project));
  const close = () => {
    setDialog(undefined);
  };
  const openProject = (projectId: string) => {
    close();
    onOpen(projectId);
  };

  return (
    <nav aria-label={texts.list} className={styles['tabs']}>
      {tabs.map(({ id, name, needsYou }) => (
        <button
          key={id}
          type="button"
          title={name}
          className={styles['tab']}
          aria-current={id === current.id ? 'page' : undefined}
          onClick={() => {
            onOpen(id);
          }}
        >
          <span className={styles['name']}>{name}</span>
          <NeedsYouBadge count={needsYou} />
        </button>
      ))}
      {projects.length > 1 && (
        <button
          type="button"
          className={styles['tab']}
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
        aria-label={texts.add}
        title={texts.add}
        aria-haspopup="dialog"
        onClick={() => {
          setDialog('add');
        }}
      >
        +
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
