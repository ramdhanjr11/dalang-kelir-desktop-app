import { useTexts } from '../../i18n/language';
import styles from './NeedsYouBadge.module.css';

export function NeedsYouBadge({ count }: { count: number }) {
  const texts = useTexts().project;
  if (count === 0) return null;
  return (
    <span className={styles['badge']}>
      <span aria-hidden="true">{count}</span>
      <span className="visually-hidden">{texts.waiting(count)}</span>
    </span>
  );
}
