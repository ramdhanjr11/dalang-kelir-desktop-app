import type { Board, Task } from '../../../shared/board';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import styles from './BoardScreen.module.css';
import { ReadyBoard } from './ReadyBoard';

export type Decision = 'approve' | 'changes';

export type BoardState =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; board: Board };

export interface BoardScreenProps {
  state: BoardState;
  onDecide: (task: Task, decision: Decision) => void;
  onRetry: () => void;
}

export function BoardScreen({ state, onDecide, onRetry }: BoardScreenProps) {
  const texts = useTexts();
  if (state.status === 'ready') return <ReadyBoard board={state.board} onDecide={onDecide} />;
  if (state.status === 'loading') {
    return (
      <GlassPanel className={styles['message']}>
        <p role="status">{texts.board.loading}</p>
      </GlassPanel>
    );
  }
  return (
    <GlassPanel className={styles['message']} role="alert">
      <h1>{texts.board.failed}</h1>
      <p>{texts.board.failedHelp}</p>
      <Button variant="primary" onClick={onRetry}>
        {texts.tryAgain}
      </Button>
    </GlassPanel>
  );
}
