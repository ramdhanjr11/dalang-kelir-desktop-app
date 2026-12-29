import type { Priority, Task } from '../../shared/board';
import { useTexts } from '../i18n/language';
import { Card } from './Card';
import { SourceTag } from './SourceTag';
import { StepProgress } from './StepProgress';
import styles from './TaskCard.module.css';

const filledBars: Record<Priority, number> = { low: 1, medium: 2, high: 3 };

function PriorityBars({ priority }: { priority: Priority }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 18 16" className={styles['bars']}>
      {[1, 2, 3].map((bar) => (
        <rect
          key={bar}
          x={(bar - 1) * 7}
          y={16 - bar * 5}
          width="4"
          height={bar * 5}
          rx="1.5"
          fillOpacity={bar <= filledBars[priority] ? 1 : 0.28}
        />
      ))}
    </svg>
  );
}

interface TaskCardProps {
  task: Task;
  /** The title of the unfinished task this one waits for. */
  waitsForTitle: string | undefined;
  onOpen: () => void;
}

export function TaskCard({ task, waitsForTitle, onOpen }: TaskCardProps) {
  const texts = useTexts().board;
  const needsYou = task.status === 'needs_you';
  const isRunning = task.status === 'running' || needsYou;
  const idleText = waitsForTitle
    ? texts.waitingFor(waitsForTitle)
    : texts.priorities[task.priority];
  return (
    <Card className={styles['card']} data-glide={task.id}>
      <h3 className={styles['title']}>
        <button type="button" className={styles['open']} onClick={onOpen}>
          {task.title}
        </button>
      </h3>
      {isRunning && task.steps && <StepProgress {...task.steps} />}
      {needsYou && (
        <p className={styles['stop']}>
          {task.stop && !task.pendingAction
            ? texts.stops[task.stop.reason]
            : texts.waitingForDecision}
        </p>
      )}
      <div className={styles['details']}>
        {isRunning && task.agent ? (
          <>
            <span aria-hidden="true" className={styles['agent']}>
              {task.agent.charAt(0)}
            </span>
            <span>{task.agent}</span>
          </>
        ) : (
          <>
            <PriorityBars priority={task.priority} />
            <span>{idleText}</span>
          </>
        )}
        <span className={styles['source']}>
          <SourceTag source={task.source} />
        </span>
      </div>
    </Card>
  );
}
