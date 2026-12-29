import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useTexts } from '../i18n/language';
import { leaveSoftly } from '../motion/leave-softly';
import { Button } from './Button';
import { CloseContext } from './CloseButton';
import styles from './Dialog.module.css';
import { useTypedText } from './use-typed-text';

export interface DialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

function LoseQuestion({ onKeep, onLose }: { onKeep: () => void; onLose: () => void }) {
  const texts = useTexts().dialog;
  return (
    <div className={styles['question']} role="alert">
      <p>{texts.lose}</p>
      <Button autoFocus onClick={onKeep}>
        {texts.keep}
      </Button>
      <Button variant="danger" onClick={onLose}>
        {texts.discard}
      </Button>
    </div>
  );
}

/** Show it only while it is open. The browser keeps focus inside and gives it back on close. */
export function Dialog({ title, onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { hasText, onInput } = useTypedText();
  const [isAsking, setIsAsking] = useState(false);

  // A layout effect closes the dialog before it leaves the page. Only then does focus return.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => {
      if (dialog) leaveSoftly(dialog, styles['scrim']);
      dialog?.close();
    };
  }, []);

  const askToClose = () => {
    if (hasText()) setIsAsking(!isAsking);
    else onClose();
  };

  return (
    <dialog
      ref={ref}
      className={styles['dialog']}
      aria-labelledby={titleId}
      onInput={onInput}
      onCancel={(event) => {
        event.preventDefault();
        askToClose();
      }}
      onMouseDown={(event) => {
        // Too easy to do by accident when there is something to lose.
        if (event.target === event.currentTarget && !hasText()) onClose();
      }}
    >
      <CloseContext value={askToClose}>
        <div className={styles['content']}>
          <h2 id={titleId} className={styles['title']}>
            {title}
          </h2>
          {children}
        </div>
      </CloseContext>
      {isAsking && (
        <LoseQuestion
          onKeep={() => {
            setIsAsking(false);
          }}
          onLose={onClose}
        />
      )}
    </dialog>
  );
}
