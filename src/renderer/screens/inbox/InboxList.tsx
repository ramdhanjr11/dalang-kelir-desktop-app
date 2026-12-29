import type { InboxItem } from '../../../shared/inbox';
import { useLanguage, useTexts } from '../../i18n/language';
import { formatMoment } from '../schedule/describe-plan';
import { describeItem } from './describe-item';
import styles from './InboxList.module.css';
import { KindTag } from './KindTag';

interface InboxListProps {
  items: InboxItem[];
  current: InboxItem | undefined;
  onOpen: (itemId: string) => void;
}

export function InboxList({ items, current, onOpen }: InboxListProps) {
  const texts = useTexts();
  const { language } = useLanguage();
  return (
    <ul className={styles['list']}>
      {items.map((item) => {
        const { title, from } = describeItem(item, texts);
        return (
          <li key={item.id}>
            <button
              type="button"
              className={styles['item']}
              aria-current={item.id === current?.id || undefined}
              onClick={() => {
                onOpen(item.id);
              }}
            >
              <KindTag kind={item.kind} />
              <span className={styles['title']}>{title}</span>
              <span className={styles['soft']}>{from}</span>
              <span className={styles['soft']}>{formatMoment(item.since, language)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
