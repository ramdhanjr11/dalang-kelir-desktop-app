import { useState } from 'react';
import { StatusNote } from '../components/StatusNote';
import { useTexts } from '../i18n/language';
import styles from './App.module.css';
import { ProjectBackground } from './ProjectBackground';
import { Screens } from './Screens';
import { TopBar } from './TopBar';
import { NoteContext, type Note } from './use-note';
import { useProjects } from './use-projects';

export function App() {
  const texts = useTexts();
  const [note, setNote] = useState<Note>();
  const state = useProjects();
  const { projects, current, open } = state;
  return (
    <NoteContext
      value={(next) => {
        // A function given to a state setter would be called, so it is wrapped once.
        setNote(() => next);
      }}
    >
      <div className={styles['app']}>
        <ProjectBackground
          index={Math.max(
            0,
            projects.findIndex(({ id }) => id === current?.id),
          )}
        />
        <TopBar
          projects={projects}
          current={current}
          onOpen={(projectId) => {
            setNote(undefined);
            open(projectId);
          }}
        />
        <main className={styles['main']}>
          <Screens key={current?.id} state={state} />
        </main>
        <StatusNote text={note?.(texts) ?? ''} />
      </div>
    </NoteContext>
  );
}
