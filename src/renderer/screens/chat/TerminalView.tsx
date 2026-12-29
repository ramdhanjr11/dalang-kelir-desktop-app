import { useEffect, useRef, useState } from 'react';
import { readChatPlace, saveChatPlace } from '../../app/chat-place';
import { useReport } from '../../app/use-note';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { openScreen } from './open-screen';
import styles from './TerminalView.module.css';

/** Takes the place of the chat while the conversation goes on in Claude Code. */
export function TerminalView({ projectId }: { projectId: string }) {
  const texts = useTexts().chat.terminal;
  const report = useReport();
  const [place, setPlace] = useState(readChatPlace);
  const screen = useRef<HTMLDivElement>(null);
  const label = texts.name;
  useEffect(
    () => (screen.current ? openScreen(screen.current, projectId, label) : undefined),
    [projectId, label],
  );
  const takeBack = async () => {
    report(await window.dalang.closeChatTerminal({ projectId }));
  };
  return (
    <GlassPanel className={styles['view']}>
      <header className={styles['bar']}>
        <h2>{texts.name}</h2>
        <Button onClick={() => void takeBack()}>{texts.takeBack}</Button>
      </header>
      <div ref={screen} className={styles['screen']} />
      <p className={styles['note']}>{texts.cost}</p>
      <div className={styles['setting']}>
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
    </GlassPanel>
  );
}
