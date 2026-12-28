import type { Work } from '../../../shared/work';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useLanguage, useTexts } from '../../i18n/language';
import { AnswerForm } from '../board/AnswerForm';
import { StopReport } from '../board/StopReport';
import { useMainAction } from '../board/use-main-action';
import styles from './AgentHeading.module.css';
import { formatTime } from './format-time';

interface AgentHeadingProps {
  projectId: string;
  work: Work;
  onLeave: () => void;
}

export function AgentHeading({ projectId, work, onLeave }: AgentHeadingProps) {
  const texts = useTexts().work;
  const { language } = useLanguage();
  const showNote = useNote();
  const { task, startedAt, projectName } = work;
  const { agent = '' } = task;
  const controls = {
    projectId,
    task,
    onClose: () => undefined,
    onRefused: (reason?: keyof ReturnType<typeof useTexts>['refusals']) => {
      if (reason) showNote(({ refusals }) => refusals[reason]);
    },
  };
  const action = useMainAction(controls);
  const isWorking = task.status === 'running' && startedAt !== undefined;

  return (
    <>
      <Button className={styles['back']} onClick={onLeave}>
        <span aria-hidden="true">‹</span> {texts.back(projectName)}
      </Button>
      <div className={styles['heading']}>
        <span aria-hidden="true" className={styles['mark']}>
          {agent.charAt(0)}
        </span>
        <div className={styles['words']}>
          <h1 className={styles['title']}>{task.title}</h1>
          <p className={styles['status']}>
            {isWorking
              ? texts.statuses.running(agent, formatTime(startedAt, language))
              : texts.statuses.idle(agent)}
          </p>
        </div>
        {action && (
          <Button variant="primary" onClick={() => void action.run()}>
            {action.text}
          </Button>
        )}
      </div>
      {task.stop && <StopReport stop={task.stop} />}
      {task.stop?.reason === 'asked' && <AnswerForm {...controls} />}
    </>
  );
}
