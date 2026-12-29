import { useState } from 'react';
import { Dialog } from '../../components/Dialog';
import { OptionList } from '../../components/OptionList';
import { useOptions } from '../../components/use-options';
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
  const [query, setQuery] = useState('');
  const found = findCommands(commands, query);
  const { list, activeId, press, restart } = useOptions(found, (command) => {
    onClose();
    command.run();
  });
  return (
    <Dialog title={texts.title} onClose={onClose}>
      <input
        type="text"
        role="combobox"
        aria-label={texts.field}
        aria-expanded="true"
        aria-controls={list.listId}
        aria-activedescendant={activeId}
        className={styles['field']}
        placeholder={texts.hint}
        value={query}
        onKeyDown={(event) => {
          if (press(event)) event.preventDefault();
        }}
        onChange={(event) => {
          setQuery(event.target.value);
          restart();
        }}
      />
      <OptionList label={texts.results} list={list} className={styles['list']} />
      <p className={styles['none']} aria-live="polite">
        {found.length === 0 && texts.none}
      </p>
    </Dialog>
  );
}
