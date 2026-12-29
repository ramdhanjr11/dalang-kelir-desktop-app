import { useId } from 'react';
import styles from './Segmented.module.css';

export interface SegmentedProps<Value extends string> {
  label: string;
  /** Two to four options. Use Select for more. */
  options: readonly { value: Value; text: string; fullName?: string; keys?: string }[];
  value: Value;
  onChange: (value: Value) => void;
}

/** Built on radio buttons, so the arrow keys work without extra code. */
export function Segmented<Value extends string>(props: SegmentedProps<Value>) {
  const { label, options, value, onChange } = props;
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className={styles['group']}>
      {options.map((option) => (
        <label key={option.value} title={option.keys} className={styles['option']}>
          <input
            type="radio"
            name={name}
            className="visually-hidden"
            aria-label={option.fullName}
            checked={option.value === value}
            onChange={() => {
              onChange(option.value);
            }}
          />
          {option.text}
        </label>
      ))}
    </div>
  );
}
