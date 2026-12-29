import { useState } from 'react';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { useAwakeChoice } from './awake-choice';
import { readChatPlace } from './chat-place';
import { ClosingDialog } from './ClosingDialog';
import styles from './App.module.css';
import { Notes } from './Notes';
import { useNotices } from './notice-settings';
import { ProjectBackground } from './ProjectBackground';
import { Screens } from './Screens';
import { Sidebar } from './Sidebar';
import { HeldAnswerContext, useHolding } from './use-held-answer';
import { useNavigation } from './use-navigation';
import { NoteContext, reportWith } from './use-note';
import { useNotes } from './use-notes';
import { useProjects } from './use-projects';
import { useUnreadableNote } from './use-unreadable-note';
import { UnsentContext, type Unsent } from './use-unsent';
import { useWaitingNotes } from './use-waiting-notes';

export function App() {
  const { notes, show, close, closeTask } = useNotes();
  const [unsent] = useState(() => new Map<string, Unsent>());
  const navigation = useNavigation();
  const state = useProjects();
  const { projects, current } = state;
  const answers = useHolding(show);
  useUnreadableNote(show);
  useWaitingNotes({
    projects: state.status === 'ready' ? projects : undefined,
    show,
    closeTask,
    isInSight: navigation.isInSight,
  });
  const open = (projectId: string, taskId?: string) => {
    navigation.openProject(taskId);
    state.open(projectId);
  };
  /** Goes on in Claude Code if the user prefers that on this computer. */
  const choose = (projectId: string, taskId?: string) => {
    open(projectId, taskId);
    const chosen = projects.find(({ id }) => id === projectId);
    const isNew = chosen !== undefined && !chosen.elsewhere && projectId !== current?.id;
    if (!isNew || taskId || readChatPlace() === 'app') return;
    void window.dalang.openChatTerminal({ projectId }).then(reportWith(show));
  };
  useAwakeChoice();
  useNotices((target) => {
    if (target) open(target.projectId, target.taskId);
    else navigation.goTo('inbox');
  });
  return (
    <NoteContext value={show}>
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
          onOpen={choose}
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
        <Notes notes={notes} onClose={close} onOpen={open} />
      </div>
    </NoteContext>
  );
}
