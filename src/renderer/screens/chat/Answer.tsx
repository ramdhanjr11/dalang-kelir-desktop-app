import { useEffect, useState } from 'react';
import { Markdown } from '../../components/Markdown';
import { useTexts } from '../../i18n/language';
import styles from './Messages.module.css';

const SHOW_COPIED_MS = 2_000;

interface AnswerProps {
  text: string;
  isStopped?: true;
}

export function Answer({ text, isStopped }: AnswerProps) {
  const texts = useTexts();
  const [note, setNote] = useState<string>();

  useEffect(() => {
    if (!note) return;
    const timer = setTimeout(() => {
      setNote(undefined);
    }, SHOW_COPIED_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [note]);

  const copy = async () => {
    const result = await window.dalang.copyText({ text });
    setNote(result.ok ? texts.chat.copied : texts.refusals[result.reason]);
  };

  return (
    <div className={styles['answer']}>
      <Markdown text={text} />
      {isStopped && <p className={styles['stopped']}>{texts.chat.stopped}</p>}
      <div className={styles['tools']} hidden={!text}>
        <button
          type="button"
          aria-label={texts.chat.copy}
          title={texts.chat.copy}
          onClick={() => void copy()}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16">
            <path d="M5.5 5.5h7v8h-7zM3.5 10.5v-8h7" />
          </svg>
        </button>
        <span role="status">{note}</span>
      </div>
    </div>
  );
}
