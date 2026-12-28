import type { InboxItem } from '../../../shared/inbox';
import { Button } from '../../components/Button';
import { useLanguage, useTexts } from '../../i18n/language';
import { PendingDecision } from '../board/PendingDecision';
import { formatMoment } from '../schedule/describe-plan';
import { describeItem } from './describe-item';
import { IdeaAnswer } from './IdeaAnswer';
import styles from './InboxDetail.module.css';
import { KindTag } from './KindTag';
import { QuestionAnswer } from './QuestionAnswer';
import { ScheduleAnswer } from './ScheduleAnswer';

function Answer({ item }: { item: InboxItem }) {
  const { project } = item;
  if (item.kind === 'schedule') return <ScheduleAnswer item={item} />;
  if (item.kind === 'idea') return <IdeaAnswer item={item} />;
  const { task } = item;
  if (task.pendingAction) {
    return <PendingDecision projectId={project.id} task={task} action={task.pendingAction} />;
  }
  return <QuestionAnswer item={item} />;
}

interface InboxDetailProps {
  item: InboxItem;
  onOpen: (projectId: string, taskId?: string) => void;
}

/** Give it the item as key, so nothing typed for one ends up at another. */
export function InboxDetail({ item, onOpen }: InboxDetailProps) {
  const texts = useTexts();
  const { language } = useLanguage();
  const { title, from } = describeItem(item, texts);
  const { project } = item;
  return (
    <div className={styles['detail']}>
      <div>
        <p className={styles['origin']}>
          <KindTag kind={item.kind} />
          <span>
            {from}. {formatMoment(item.since, language)}
          </span>
        </p>
        <h2 className={styles['title']}>{title}</h2>
      </div>
      <Answer item={item} />
      <Button
        className={styles['open']}
        onClick={() => {
          onOpen(project.id, item.kind === 'question' ? item.task.id : undefined);
        }}
      >
        {texts.inbox.openProject(project.name)}
      </Button>
    </div>
  );
}
