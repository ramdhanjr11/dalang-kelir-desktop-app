import { useId } from 'react';
import { joinClasses } from './join-classes';
import styles from './Select.module.css';

export interface SelectProps<Value extends string> {
  label: string;
  options: readonly { value: Value; text: string }[];
  value: Value;
  onChange: (value: Value) => void;
  /** Only where the choice explains itself, such as the model in the top bar. */
  isLabelHidden?: boolean;
}

export function Select<Value extends string>(props: SelectProps<Value>) {
  const { label, options, value, onChange, isLabelHidden = false } = props;
  const id = useId();
  return (
    <div className={styles['field']}>
      <label htmlFor={id} className={isLabelHidden ? 'visually-hidden' : undefined}>
        {label}
      </label>
      <div className={styles['control']}>
        <select
          id={id}
          className={joinClasses(styles['select'], isLabelHidden ? styles['quiet'] : undefined)}
          value={value}
          onChange={(event) => {
            const chosen = options.find((option) => option.value === event.target.value);
            if (chosen) onChange(chosen.value);
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.text}
            </option>
          ))}
        </select>
        <svg aria-hidden="true" viewBox="0 0 24 24" className={styles['arrow']}>
          <path d="M6 9.5l6 6 6-6" />
        </svg>
      </div>
    </div>
  );
}
