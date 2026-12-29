import type { Task } from '../../../shared/board';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import { AnswerForm } from '../board/AnswerForm';
import { StopReport } from '../board/StopReport';
import styles from './AgentSummary.module.css';
import { useTaskControls } from './use-task-controls';

interface AgentSummaryProps {
  projectId: string;
  task: Task;
  onOpenWork: () => void;
}

/** Who works on a task and what can be done about it, for a narrow place. */
export function AgentSummary({ projectId, task, onOpenWork }: AgentSummaryProps) {
  const texts = useTexts();
  const { controls, action, openTerminal } = useTaskControls(projectId, task);
  const { agent = '', title, status, stop } = task;
  return (
    <>
      <div className={styles['who']}>
        <span aria-hidden="true" className={styles['mark']}>
          {agent.charAt(0)}
        </span>
        <div className={styles['words']}>
          <h2 className={styles['title']}>{title}</h2>
          <p className={styles['state']}>
            {agent}, {texts.board.statuses[status]}
          </p>
        </div>
      </div>
      {stop && <StopReport stop={stop} />}
      {stop?.reason === 'asked' && <AnswerForm {...controls} />}
      <div className={styles['actions']}>
        {action && (
          <Button variant="primary" onClick={() => void action.run()}>
            {action.text}
          </Button>
        )}
        <Button onClick={onOpenWork}>{texts.work.open}</Button>
        <Button onClick={() => void openTerminal()}>{texts.work.openTerminal}</Button>
      </div>
    </>
  );
}
