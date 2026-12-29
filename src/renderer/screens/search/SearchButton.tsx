import { useState } from 'react';
import { shortcuts, useShortcuts } from '../../app/shortcuts';
import { Keys } from '../../components/Keys';
import { useTexts } from '../../i18n/language';
import type { Command } from './find-commands';
import styles from './SearchButton.module.css';
import { SearchDialog } from './SearchDialog';

/** Opens the list of everything, and makes the shortcuts of that list work. */
export function SearchButton({ commands }: { commands: Command[] }) {
  const texts = useTexts().search;
  const [isOpen, setIsOpen] = useState(false);
  const open = () => {
    setIsOpen(true);
  };
  useShortcuts([{ keys: shortcuts.search, run: open }, ...commands]);
  return (
    <>
      <button
        type="button"
        className={styles['search']}
        aria-haspopup="dialog"
        aria-keyshortcuts="Control+K"
        onClick={open}
      >
        {texts.open}
        <Keys>{shortcuts.search}</Keys>
      </button>
      {isOpen && (
        <SearchDialog
          commands={commands}
          onClose={() => {
            setIsOpen(false);
          }}
        />
      )}
    </>
  );
}
