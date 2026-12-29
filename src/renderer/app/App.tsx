import { useEffect, useState } from 'react';
import { StatusNote } from '../components/StatusNote';
import { useTexts } from '../i18n/language';
import styles from './App.module.css';
import { ProjectBackground } from './ProjectBackground';
import { Screens } from './Screens';
import { Sidebar } from './Sidebar';
import { HeldAnswerContext, useHolding } from './use-held-answer';
import { useNavigation } from './use-navigation';
import { NoteContext, type Note } from './use-note';
import { useProjects } from './use-projects';
import { UnsentContext } from './use-unsent';

/** Long enough to read two sentences without hurry. */
const NOTE_STAYS_MS = 10_000;

export function App() {
  const texts = useTexts();
  const [note, setNote] = useState<Note>();
  const [unsent] = useState(() => new Map<string, string>());
  const navigation = useNavigation();
  const state = useProjects();
  const { projects, current } = state;
  const answers = useHolding((next) => {
    setNote(() => next);
  });
  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => {
      setNote(undefined);
    }, NOTE_STAYS_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [note]);
  const open = (projectId: string, taskId?: string) => {
    setNote(undefined);
    navigation.openProject(taskId);
    state.open(projectId);
  };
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
        <Sidebar
          projects={projects}
          current={current}
          onOpen={open}
          screen={navigation.screen}
          onGoTo={(screen) => {
            setNote(undefined);
            navigation.goTo(screen);
          }}
          onStopAll={answers.undo}
        />
        <main className={styles['main']}>
          <UnsentContext value={unsent}>
            <HeldAnswerContext value={answers}>
              <Screens key={current?.id} state={{ ...state, open }} navigation={navigation} />
            </HeldAnswerContext>
          </UnsentContext>
        </main>
        <StatusNote text={note?.(texts) ?? ''} />
      </div>
    </NoteContext>
  );
}
