import { useState } from 'react';
import { useUnsent } from '../../app/use-unsent';
import { Button } from '../../components/Button';
import { TextArea } from '../../components/TextArea';
import { useTexts } from '../../i18n/language';
import { ChatOptions } from './ChatOptions';
import styles from './Composer.module.css';

interface ComposerProps {
  projectId: string;
  isThinking: boolean;
  contextPercent: number | undefined;
}

export function Composer({ projectId, isThinking, contextPercent }: ComposerProps) {
  const texts = useTexts();
  const { text, write, read } = useUnsent(projectId);
  const [error, setError] = useState<string>();

  const send = async (message: string) => {
    if (!message.trim()) {
      setError(texts.chat.missing);
      return;
    }
    // Cleared at once, so the next message can be typed. It comes back if sending fails.
    write('');
    const result = await window.dalang.sendMessage({ projectId, text: message });
    if (result.ok) return;
    write(read() || message);
    setError(texts.refusals[result.reason]);
  };
  const stop = async () => {
    const result = await window.dalang.stopAnswer({ projectId });
    if (!result.ok) setError(texts.refusals[result.reason]);
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void send(text);
      }}
    >
      {!text && !isThinking && (
        <div className={styles['suggestions']}>
          {texts.chat.suggestions.map((suggestion) => (
            <button key={suggestion} type="button" onClick={() => void send(suggestion)}>
              {suggestion}
            </button>
          ))}
        </div>
      )}
      <div className={styles['box']}>
        <TextArea
          isBare
          label={texts.chat.message}
          hint={texts.chat.keys}
          error={error}
          placeholder={texts.chat.placeholder}
          value={text}
          maxLength={20_000}
          onChange={(event) => {
            write(event.target.value);
            setError(undefined);
          }}
          onKeyDown={(event) => {
            // Enter also confirms a word in some keyboards, such as Japanese ones.
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void send(text);
          }}
        />
        <div className={styles['row']}>
          <ChatOptions projectId={projectId} contextPercent={contextPercent} />
          {isThinking ? (
            <Button key="stop" variant="danger" onClick={() => void stop()}>
              {texts.chat.stop}
            </Button>
          ) : (
            <Button key="send" type="submit" variant="primary" title={texts.chat.keys}>
              {texts.chat.send}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}
