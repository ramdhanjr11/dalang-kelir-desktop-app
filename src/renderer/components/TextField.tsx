import { useId, type ComponentProps, type ReactNode } from 'react';
import { joinClasses } from './join-classes';
import styles from './TextField.module.css';

export interface TextFieldProps extends Omit<ComponentProps<'input'>, 'id' | 'className'> {
  label: string;
  /** Says how to fix the problem, not only that there is one. */
  error?: string | undefined;
  /** Inside the field at its end, such as a button. */
  end?: ReactNode;
}

export function TextField({ label, error, end, ...rest }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  return (
    <div className={styles['field']}>
      <label htmlFor={id}>{label}</label>
      <div className={styles['control']}>
        <input
          id={id}
          type="text"
          className={joinClasses(styles['input'], end ? styles['shorter'] : undefined)}
          aria-invalid={Boolean(error)}
          aria-describedby={errorId}
          {...rest}
        />
        {end}
      </div>
      <p id={errorId} className={styles['error']} aria-live="polite">
        {error}
      </p>
    </div>
  );
}
