import type { TaskItem } from '../../../shared/inbox';
import { useHeldAnswer } from '../../app/use-held-answer';
import { useUnsent } from '../../app/use-unsent';
import { Button } from '../../components/Button';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { useTexts } from '../../i18n/language';
import { AnswerFields } from '../board/AnswerFields';
import styles from './InboxDetail.module.css';

export function QuestionAnswer({ item }: { item: TaskItem }) {
  const { board } = useTexts();
  const { hold } = useHeldAnswer();
  // Kept while the answer is held, so undoing it brings the words back.
  const { text, change } = useUnsent(item.id);
  const write = (next: string) => {
    change({ text: next });
  };
  const { project, task } = item;
  const { stop, options } = task;

  const goOn = (message?: string) => {
    const request = { projectId: project.id, taskId: task.id, ...(message && { message }) };
    hold({
      itemId: item.id,
      title: task.title,
      send: () => window.dalang.startTask(request),
      note: (texts) => texts.board.started(task.title),
    });
  };
  return (
    <>
      {stop?.failure && <p className={styles['reason']}>{board.failures[stop.failure]}</p>}
      {stop?.detail && <p className={styles['text']}>{stop.detail}</p>}
      {stop?.failure === 'signed_out' && <ClaudeSignIn />}
      {stop?.reason === 'failed' ? (
        <Button
          variant="primary"
          className={styles['open']}
          onClick={() => {
            goOn();
          }}
        >
          {board.tryAgain}
        </Button>
      ) : (
        <AnswerFields options={options} text={text} onWrite={write} onAnswer={goOn} />
      )}
    </>
  );
}
