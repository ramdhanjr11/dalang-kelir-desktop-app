import { useRef } from 'react';
import { useTexts } from '../../i18n/language';
import styles from './Composer.module.css';
import { Paperclip } from './Paperclip';

export function AttachButton({ onChoose }: { onChoose: (files: File[]) => void }) {
  const { files: texts } = useTexts().chat;
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className={styles['attach']}
        aria-label={texts.attach}
        title={texts.attach}
        onClick={() => input.current?.click()}
      >
        <Paperclip />
      </button>
      <input
        ref={input}
        hidden
        multiple
        type="file"
        data-testid="files"
        onChange={(event) => {
          onChoose([...(event.target.files ?? [])]);
          // So the same file can be chosen again after it was removed.
          event.target.value = '';
        }}
      />
    </>
  );
}
