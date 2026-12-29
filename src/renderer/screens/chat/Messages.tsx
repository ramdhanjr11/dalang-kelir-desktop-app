import { Fragment } from 'react';
import type { Chat, ChatMessage } from '../../../shared/chat';
import { useFollowEnd } from '../../app/use-follow-end';
import { Button } from '../../components/Button';
import { Markdown } from '../../components/Markdown';
import { Gunungan } from '../../components/Gunungan';
import { useTexts } from '../../i18n/language';
import { Message } from './Message';
import { isNearTop, leaveTop } from './use-older';
import styles from './Messages.module.css';

const isOfDalang = (message?: ChatMessage) =>
  message?.from === 'dalang' || message?.from === 'work';

function DalangName() {
  return (
    <p className={styles['name']}>
      <Gunungan />
      {useTexts().chat.dalang}
    </p>
  );
}

interface MessagesProps {
  chat: Chat;
  /** What Dalang is still writing. */
  draft: string;
  onOlder: (shown: number) => void;
}

export function Messages({ chat, draft, onOlder }: MessagesProps) {
  const texts = useTexts().chat;
  const newest = chat.messages.at(-1);
  // A message with steps grows without getting a new id.
  const steps = newest?.from === 'work' ? newest.steps.length : 0;
  const newestKey = `${newest?.id ?? ''} ${String(steps)} ${String(chat.isThinking)} ${String(draft.length)}`;
  const { ref, onScroll } = useFollowEnd(newestKey, newest?.from === 'you' && !draft);

  const showOlder = () => {
    leaveTop(ref);
    onOlder(chat.messages.length);
  };

  return (
    <div
      ref={ref}
      role="log"
      aria-label={texts.name}
      tabIndex={0}
      className={styles['messages']}
      onScroll={(event) => {
        onScroll(event);
        if (chat.hasOlder && isNearTop(event.currentTarget)) showOlder();
      }}
    >
      {chat.hasOlder && (
        <Button className={styles['older']} onClick={showOlder}>
          {texts.older}
        </Button>
      )}
      {chat.messages.length === 0 && <p className={styles['empty']}>{texts.empty}</p>}
      {chat.messages.map((message, index) => (
        <Fragment key={message.id}>
          {isOfDalang(message) && !isOfDalang(chat.messages[index - 1]) && <DalangName />}
          <Message message={message} />
        </Fragment>
      ))}
      {draft && !isOfDalang(newest) && <DalangName />}
      {draft && (
        // Read out once it is finished, not word by word.
        <div aria-live="off" className={styles['answer']}>
          <Markdown text={draft} />
        </div>
      )}
      {chat.isThinking && !draft && (
        <p className={styles['thinking']}>
          <span aria-hidden="true" className={styles['dots']}>
            <i />
            <i />
            <i />
          </span>
          {texts.thinking}
        </p>
      )}
    </div>
  );
}
