import type { TaskSource } from '../../shared/board';
import { useTexts } from '../i18n/language';
import { sourceText } from './source-text';
import styles from './SourceTag.module.css';

export function SourceTag({ source }: { source: TaskSource }) {
  return <span className={styles['tag']}>{sourceText(source, useTexts())}</span>;
}
