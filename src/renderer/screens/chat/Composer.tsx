import { useRef, useState } from 'react';
import { useUnsent } from '../../app/use-unsent';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import { AttachButton } from './AttachButton';
import { ChatOptions } from './ChatOptions';
import styles from './Composer.module.css';
import { MessageField } from './MessageField';
import { readSlash, type SlashCommand } from './slash-commands';
import { Suggestions } from './Suggestions';
import { UnsentFiles } from './UnsentFiles';
import { useAttach } from './use-attach';
import { useSend } from './use-send';
import { useSlash, type ChatActions } from './use-slash';

interface ComposerProps {
  projectId: string;
  isThinking: boolean;
  contextPercent: number | undefined;
  actions: ChatActions;
}

export function Composer(props: ComposerProps) {
  const { projectId, isThinking, contextPercent, actions } = props;
  const texts = useTexts();
  const unsent = useUnsent(projectId);
  const { text, files, change } = unsent;
  const { error, setError, send, stop } = useSend(projectId, unsent);
  const [isSwitching, setIsSwitching] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const attach = useAttach(unsent, setError);
  const choose = (chosen: File[]) => {
    setError(undefined);
    void attach(chosen);
  };

  const runSlash = useSlash({
    projectId,
    actions,
    chooseModel: () => {
      const select = form.current?.querySelector('select');
      select?.focus();
      select?.showPicker();
    },
    changeAccount: () => {
      setIsSwitching(true);
    },
  });
  const run = (command: SlashCommand) => {
    change({ text: '' });
    runSlash(command);
  };

  const submit = (message: string) => {
    const command = readSlash(message);
    if (command) run(command);
    else void send(message);
  };

  return (
    <form
      ref={form}
      className={styles['composer']}
      onSubmit={(event) => {
        event.preventDefault();
        submit(text);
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
        <MessageField
          text={text}
          error={error}
          onChange={(next) => {
            change({ text: next });
            setError(undefined);
          }}
          onAttach={choose}
          onSend={() => {
            submit(text);
          }}
          onCommand={run}
        />
        <div className={styles['row']}>
          <AttachButton onChoose={choose} />
          <ChatOptions
            projectId={projectId}
            contextPercent={contextPercent}
            isSwitching={isSwitching}
            onSwitch={setIsSwitching}
          />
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
