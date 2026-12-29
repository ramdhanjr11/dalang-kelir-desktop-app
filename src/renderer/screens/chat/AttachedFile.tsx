import styles from './AttachedFile.module.css';
import { Paperclip } from './Paperclip';

interface AttachedFileProps {
  name: string;
  /** Missing once the message was sent. */
  remove?: { label: string; run: () => void };
}

export function AttachedFile({ name, remove }: AttachedFileProps) {
  return (
    <li className={styles['file']} title={name}>
      <Paperclip />
      <span className={styles['name']}>{name}</span>
      {remove && (
        <button type="button" aria-label={remove.label} title={remove.label} onClick={remove.run}>
          <span aria-hidden="true">×</span>
        </button>
      )}
    </li>
  );
}
