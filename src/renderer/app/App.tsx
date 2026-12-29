import { useEffect, useState } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { StatusNote } from '../components/StatusNote';
import { useTexts } from '../i18n/language';
import { RECOVERED } from '../../shared/request-names';
import { ClosingDialog } from './ClosingDialog';
import styles from './App.module.css';
import { ProjectBackground } from './ProjectBackground';
import { Screens } from './Screens';
import { Sidebar } from './Sidebar';
import { HeldAnswerContext, useHolding } from './use-held-answer';
import { useNavigation } from './use-navigation';
import { NoteContext, type Note } from './use-note';
import { useProjects } from './use-projects';
import { UnsentContext, type Unsent } from './use-unsent';

/** Long enough to read two sentences without hurry. */
const NOTE_STAYS_MS = 10_000;

/** Said once after the page had crashed. */
function readFirstNote(): Note | undefined {
  if (location.hash !== `#${RECOVERED}`) return undefined;
  history.replaceState(null, '', location.pathname);
  return ({ broken }) => broken.recovered;
}

export function App() {
  const texts = useTexts();
  const [note, setNote] = useState<Note | undefined>(readFirstNote);
  const [unsent] = useState(() => new Map<string, Unsent>());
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
          navigation={navigation}
          onStopAll={answers.undo}
        />
        <main className={styles['main']}>
          <UnsentContext value={unsent}>
            <HeldAnswerContext value={answers}>
              <ErrorBoundary key={`${current?.id ?? ''} ${navigation.screen}`}>
                <Screens key={current?.id} state={{ ...state, open }} navigation={navigation} />
              </ErrorBoundary>
            </HeldAnswerContext>
          </UnsentContext>
        </main>
        <ClosingDialog />
        <StatusNote text={note?.(texts) ?? ''} />
      </div>
    </NoteContext>
  );
}
