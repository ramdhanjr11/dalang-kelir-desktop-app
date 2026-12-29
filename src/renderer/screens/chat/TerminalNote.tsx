import { useState } from 'react';
import { readChatPlace, saveChatPlace } from '../../app/chat-place';
import { useReport } from '../../app/use-note';
import { Button } from '../../components/Button';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import styles from './ChatScreen.module.css';

/** Takes the place of the message field while the conversation goes on in Claude Code. */
export function TerminalNote({ projectId }: { projectId: string }) {
  const texts = useTexts().chat.terminal;
  const report = useReport();
  const [place, setPlace] = useState(readChatPlace);
  const takeBack = async () => {
    report(await window.dalang.closeChatTerminal({ projectId }));
  };
  return (
    <div className={styles['elsewhere']}>
      <p>{texts.isOpen}</p>
      <Button variant="primary" onClick={() => void takeBack()}>
        {texts.takeBack}
      </Button>
      <div className={styles['place']}>
        <span aria-hidden="true">{texts.place}</span>
        <Segmented
          label={texts.place}
          value={place}
          options={[
            { value: 'app', text: texts.places.app },
            { value: 'terminal', text: texts.places.terminal },
          ]}
          onChange={(next) => {
            setPlace(next);
            saveChatPlace(next);
          }}
        />
      </div>
    </div>
  );
}
