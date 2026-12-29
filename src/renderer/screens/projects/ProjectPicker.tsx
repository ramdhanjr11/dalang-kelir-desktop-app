import { useState } from 'react';
import type { ProjectSummary } from '../../../shared/project';
import { Dialog } from '../../components/Dialog';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './ProjectPicker.module.css';
import { ArchivedProjects } from './ArchivedProjects';
import { ProjectRow } from './ProjectRow';

interface ProjectPickerProps {
  projects: ProjectSummary[];
  onOpen: (projectId: string) => void;
  onClose: () => void;
}

const groups = ['needsYou', 'working', 'quiet'] as const;

function groupOf({ needsYou, running, isDalangThinking }: ProjectSummary) {
  if (needsYou > 0) return 'needsYou';
  return running > 0 || isDalangThinking ? 'working' : 'quiet';
}

/** Every project, with those that wait for the user first. */
export function ProjectPicker({ projects, onOpen, onClose }: ProjectPickerProps) {
  const texts = useTexts().project;
  const [query, setQuery] = useState('');
  const wanted = query.trim().toLowerCase();
  const found = projects.filter(({ name }) => name.toLowerCase().includes(wanted));
  return (
    <Dialog title={texts.list} onClose={onClose}>
      <TextField
        type="search"
        label={texts.search}
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
        }}
      />
      <div className={styles['list']}>
        {found.length === 0 && <p>{texts.noMatch}</p>}
        {groups.map((group) => {
          const members = found.filter((project) => groupOf(project) === group);
          if (members.length === 0) return null;
          return (
            <section key={group} aria-label={texts.groups[group]}>
              <h3 className={styles['group']}>{texts.groups[group]}</h3>
              {members.map((project) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  onOpen={() => {
                    onOpen(project.id);
                  }}
                />
              ))}
            </section>
          );
        })}
        <ArchivedProjects />
      </div>
    </Dialog>
  );
}
