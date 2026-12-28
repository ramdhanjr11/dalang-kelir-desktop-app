import { useState } from 'react';
import { StatusNote } from '../components/StatusNote';
import { useTexts } from '../i18n/language';
import styles from './App.module.css';
import { ProjectBackground } from './ProjectBackground';
import { Screens } from './Screens';
import { TopBar } from './TopBar';
import { NoteContext, type Note } from './use-note';

export function App() {
  const texts = useTexts();
  const [note, setNote] = useState<Note>();
  return (
    <NoteContext
      value={(next) => {
        // A function given to a state setter would be called, so it is wrapped once.
        setNote(() => next);
      }}
    >
      <div className={styles['app']}>
        <ProjectBackground />
        <TopBar />
        <main className={styles['main']}>
          <Screens />
        </main>
        <StatusNote text={note?.(texts) ?? ''} />
      </div>
    </NoteContext>
  );
}
