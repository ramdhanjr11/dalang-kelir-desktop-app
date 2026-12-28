import { StatusNote } from '../components/StatusNote';
import { BoardScreen } from '../screens/board/BoardScreen';
import { useSampleBoard } from '../screens/board/use-sample-board';
import styles from './App.module.css';
import { ProjectBackground } from './ProjectBackground';
import { TopBar } from './TopBar';

export function App() {
  const { board, decide, note } = useSampleBoard();
  return (
    <div className={styles['app']}>
      <ProjectBackground />
      <TopBar />
      <main className={styles['main']}>
        <BoardScreen
          state={{ status: 'ready', board }}
          onDecide={decide}
          onRetry={() => undefined}
        />
      </main>
      <StatusNote text={note} />
    </div>
  );
}
