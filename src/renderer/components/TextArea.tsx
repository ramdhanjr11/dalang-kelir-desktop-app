import { useId, type ComponentProps } from 'react';
import { joinClasses } from './join-classes';
import styles from './TextField.module.css';

interface TextAreaProps extends Omit<ComponentProps<'textarea'>, 'id' | 'className'> {
  label: string;
  hint: string;
  error?: string | undefined;
}

/** A field for longer text. It grows with what is written. */
export function TextArea({ label, hint, error, ...rest }: TextAreaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={styles['field']}>
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        rows={2}
        className={joinClasses(styles['input'], styles['long'])}
        aria-invalid={Boolean(error)}
        aria-describedby={hintId}
        {...rest}
      />
      <p id={hintId} className={error ? styles['error'] : styles['hint']} aria-live="polite">
        {error ?? hint}
      </p>
    </div>
  );
}
