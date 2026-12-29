import styles from './Keys.module.css';

/** A shortcut next to its action. Screen readers get it from `aria-keyshortcuts` instead. */
export function Keys({ children }: { children: string }) {
  return (
    <kbd aria-hidden="true" className={styles['keys']}>
      {children}
    </kbd>
  );
}
