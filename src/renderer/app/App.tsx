import { useState } from 'react';
import { StatusNote } from '../components/StatusNote';
import { useTexts } from '../i18n/language';
import { ReportScreen } from '../screens/report/ReportScreen';
import styles from './App.module.css';
import { ProjectBackground } from './ProjectBackground';
import { Screens } from './Screens';
import { TopBar } from './TopBar';
import { NoteContext, type Note } from './use-note';
import { useProjects } from './use-projects';
import { UnsentContext } from './use-unsent';

export function App() {
  const texts = useTexts();
  const [note, setNote] = useState<Note>();
  const [unsent] = useState(() => new Map<string, string>());
  const [isReportOpen, setIsReportOpen] = useState(false);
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
            setIsReportOpen(false);
            open(projectId);
          }}
          isReportOpen={isReportOpen}
          onOpenReport={() => {
            setNote(undefined);
            setIsReportOpen(true);
          }}
        />
        <main className={styles['main']}>
          <UnsentContext value={unsent}>
            {isReportOpen ? (
              <ReportScreen projects={projects} />
            ) : (
              <Screens key={current?.id} state={state} />
            )}
          </UnsentContext>
        </main>
        <StatusNote text={note?.(texts) ?? ''} />
      </div>
    </NoteContext>
  );
}
