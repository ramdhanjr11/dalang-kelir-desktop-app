import { useState } from 'react';
import { Button } from '../../components/Button';
import { TextArea } from '../../components/TextArea';
import { useTexts } from '../../i18n/language';
import styles from './Composer.module.css';

interface ComposerProps {
  projectId: string;
  isThinking: boolean;
}

export function Composer({ projectId, isThinking }: ComposerProps) {
  const texts = useTexts();
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();

  const send = async () => {
    if (!text.trim()) {
      setError(texts.chat.missing);
      return;
    }
    // Cleared at once, so the next message can be typed. It comes back if sending fails.
    setText('');
    const result = await window.dalang.sendMessage({ projectId, text });
    if (result.ok) return;
    setText((typed) => typed || text);
    setError(texts.refusals[result.reason]);
  };

  const stop = async () => {
    const result = await window.dalang.stopAnswer({ projectId });
    if (!result.ok) setError(texts.refusals[result.reason]);
  };

  return (
    <form
      className={styles['composer']}
      onSubmit={(event) => {
        event.preventDefault();
        void send();
      }}
    >
      <TextArea
        label={texts.chat.message}
        hint={texts.chat.keys}
        error={error}
        placeholder={texts.chat.placeholder}
        value={text}
        maxLength={20_000}
        onChange={(event) => {
          setText(event.target.value);
          setError(undefined);
        }}
        onKeyDown={(event) => {
          // Enter also confirms a word in some keyboards, such as Japanese ones.
          if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
          event.preventDefault();
          void send();
        }}
      />
      {isThinking ? (
        <Button key="stop" variant="danger" onClick={() => void stop()}>
          {texts.chat.stop}
        </Button>
      ) : (
        <Button key="send" type="submit" variant="primary">
          {texts.chat.send}
        </Button>
      )}
    </form>
  );
}
