import { joinClasses } from './join-classes';
import { Keys } from './Keys';
import styles from './OptionList.module.css';

export interface ListOption {
  id: string;
  name: string;
  detail?: string;
  keys?: string;
}

interface OptionListProps<Option extends ListOption> {
  label: string;
  /** From `useOptions`, which also handles the keys. */
  list: {
    listId: string;
    idOf: (index: number) => string;
    chosen: number;
    onPoint: (index: number) => void;
    options: Option[];
    onTake: (option: Option) => void;
  };
  className?: string | undefined;
}

export function OptionList<Option extends ListOption>(props: OptionListProps<Option>) {
  const { label, className } = props;
  const { listId, idOf, chosen, onPoint, options, onTake } = props.list;
  return (
    <ul
      id={listId}
      role="listbox"
      aria-label={label}
      className={joinClasses(styles['list'], className)}
      // The focus stays in the field.
      onMouseDown={(event) => {
        event.preventDefault();
      }}
    >
      {options.map((option, index) => (
        <li
          key={option.id}
          id={idOf(index)}
          role="option"
          aria-selected={index === chosen}
          aria-keyshortcuts={option.keys?.replace('Ctrl', 'Control')}
          className={styles['option']}
          onMouseMove={() => {
            onPoint(index);
          }}
          onClick={() => {
            onTake(option);
          }}
        >
          <span className={styles['name']}>{option.name}</span>
          <span className={styles['detail']}>{option.detail}</span>
          {option.keys && <Keys>{option.keys}</Keys>}
        </li>
      ))}
    </ul>
  );
}
