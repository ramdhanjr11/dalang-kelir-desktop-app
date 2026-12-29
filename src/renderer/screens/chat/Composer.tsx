import { useState } from 'react';
import { useUnsent } from '../../app/use-unsent';
import { Button } from '../../components/Button';
import { TextArea } from '../../components/TextArea';
import { useTexts } from '../../i18n/language';
import { AttachButton } from './AttachButton';
import { ChatOptions } from './ChatOptions';
import styles from './Composer.module.css';
import { Suggestions } from './Suggestions';
import { UnsentFiles } from './UnsentFiles';
import { useAttach } from './use-attach';

interface ComposerProps {
  projectId: string;
  isThinking: boolean;
  contextPercent: number | undefined;
}

export function Composer({ projectId, isThinking, contextPercent }: ComposerProps) {
  const texts = useTexts();
  const unsent = useUnsent(projectId);
  const { text, files, change, read } = unsent;
  const [error, setError] = useState<string>();
  const attach = useAttach(unsent, setError);
  const choose = (chosen: File[]) => {
    setError(undefined);
    void attach(chosen);
  };

  const send = async (message: string) => {
    if (!message.trim()) {
      setError(texts.chat.missing);
      return;
    }
    // Cleared at once, so the next message can be typed. It comes back if sending fails.
    change({ text: '', files: [] });
    const result = await window.dalang.sendMessage({ projectId, text: message, files });
    if (result.ok) return;
    const newer = read();
    change({
      text: newer.text || message,
      files: newer.files.length > 0 ? newer.files : files,
    });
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
        void send(text);
      }}
    >
      {!text && files.length === 0 && !isThinking && (
        <Suggestions onChoose={(suggestion) => void send(suggestion)} />
      )}
      <div className={styles['box']}>
        <UnsentFiles
          files={files}
          onChange={(next) => {
            change({ files: next });
          }}
        />
        <TextArea
          isBare
          label={texts.chat.message}
          hint={texts.chat.keys}
          error={error}
          placeholder={texts.chat.placeholder}
          value={text}
          maxLength={20_000}
          onChange={(event) => {
            change({ text: event.target.value });
            setError(undefined);
          }}
          onPaste={(event) => {
            const { files: pasted, types } = event.clipboardData;
            // Word and Excel add a picture of what was copied. The text is what is meant.
            if (pasted.length === 0 || types.includes('text/plain')) return;
            event.preventDefault();
            choose([...pasted]);
          }}
          onKeyDown={(event) => {
            // Enter also confirms a word in some keyboards, such as Japanese ones.
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            void send(text);
          }}
        />
        <div className={styles['row']}>
          <AttachButton onChoose={choose} />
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
