import type { InboxKind } from '../../../shared/inbox';
import { joinClasses } from '../../components/join-classes';
import { useTexts } from '../../i18n/language';
import styles from './KindTag.module.css';

export function KindTag({ kind }: { kind: InboxKind }) {
  const { kinds } = useTexts().inbox;
  const isIdea = kind === 'idea';
  return (
    <span className={joinClasses(styles['tag'], isIdea ? undefined : styles['asking'])}>
      {kinds[kind]}
    </span>
  );
}
