import { useId, type ComponentProps } from 'react';
import { joinClasses } from './join-classes';
import styles from './TextField.module.css';

interface TextAreaProps extends Omit<ComponentProps<'textarea'>, 'id' | 'className'> {
  label: string;
  hint: string;
  error?: string | undefined;
  /** Inside a box that is the field itself. The placeholder then says what it is for. */
  isBare?: boolean;
}

/** A field for longer text. It grows with what is written. */
export function TextArea({ label, hint, error, isBare = false, ...rest }: TextAreaProps) {
  const id = useId();
  const hintId = `${id}-hint`;
  return (
    <div className={styles['field']}>
      <label htmlFor={id} className={isBare ? 'visually-hidden' : undefined}>
        {label}
      </label>
      <textarea
        id={id}
        rows={2}
        className={joinClasses(
          styles['input'],
          styles['long'],
          isBare ? styles['bare'] : undefined,
        )}
        aria-invalid={Boolean(error)}
        aria-describedby={hintId}
        {...rest}
      />
      <p
        id={hintId}
        className={error ? styles['error'] : isBare ? 'visually-hidden' : styles['hint']}
        aria-live="polite"
      >
        {error ?? hint}
      </p>
    </div>
  );
}
