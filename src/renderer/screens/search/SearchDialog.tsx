import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { Dialog } from '../../components/Dialog';
import { Keys } from '../../components/Keys';
import { useTexts } from '../../i18n/language';
import { findCommands, type Command } from './find-commands';
import styles from './SearchDialog.module.css';

interface SearchDialogProps {
  commands: Command[];
  onClose: () => void;
}

/** The focus stays in the field, and the arrow keys move through the list below it. */
export function SearchDialog({ commands, onClose }: SearchDialogProps) {
  const texts = useTexts().search;
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [chosen, setChosen] = useState(0);
  const found = findCommands(commands, query);
  const idOf = (index: number) => `${listId}-${String(index)}`;

  const run = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    command.run();
  };
  const press = (event: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (event.key === 'Enter') run(found[chosen]);
    if (!step && event.key !== 'Enter') return;
    event.preventDefault();
    if (!step || found.length === 0) return;
    const next = (chosen + step + found.length) % found.length;
    setChosen(next);
    list.current?.children[next]?.scrollIntoView({ block: 'nearest' });
  };
  return (
    <Dialog title={texts.title} onClose={onClose}>
      <input
        type="text"
        role="combobox"
        aria-label={texts.field}
        aria-expanded="true"
        aria-controls={listId}
        aria-activedescendant={found[chosen] && idOf(chosen)}
        className={styles['field']}
        placeholder={texts.hint}
        value={query}
        onKeyDown={press}
        onChange={(event) => {
          setQuery(event.target.value);
          setChosen(0);
        }}
      />
      <ul
        ref={list}
        id={listId}
        role="listbox"
        aria-label={texts.results}
        className={styles['list']}
      >
        {found.map((command, index) => (
          <li
            key={command.id}
            id={idOf(index)}
            role="option"
            aria-selected={index === chosen}
            aria-keyshortcuts={command.keys?.replace('Ctrl', 'Control')}
            className={styles['option']}
            onMouseMove={() => {
              setChosen(index);
            }}
            onClick={() => {
              run(command);
            }}
          >
            <span className={styles['name']}>{command.name}</span>
            <span className={styles['detail']}>{command.detail}</span>
            {command.keys && <Keys>{command.keys}</Keys>}
          </li>
        ))}
      </ul>
      <p className={styles['none']} aria-live="polite">
        {found.length === 0 && texts.none}
      </p>
    </Dialog>
  );
}
