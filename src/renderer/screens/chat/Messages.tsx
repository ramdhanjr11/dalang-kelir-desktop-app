import { Fragment } from 'react';
import type { Chat, ChatMessage } from '../../../shared/chat';
import { useFollowEnd } from '../../app/use-follow-end';
import { Gunungan } from '../../components/Gunungan';
import { useTexts } from '../../i18n/language';
import { Message } from './Message';
import styles from './Messages.module.css';

const isOfDalang = (message?: ChatMessage) =>
  message?.from === 'dalang' || message?.from === 'work';

export function Messages({ chat }: { chat: Chat }) {
  const texts = useTexts().chat;
  const newest = chat.messages.at(-1);
  // A message with steps grows without getting a new id.
  const steps = newest?.from === 'work' ? newest.steps.length : 0;
  const newestKey = `${newest?.id ?? ''} ${String(steps)} ${String(chat.isThinking)}`;
  const { ref, onScroll } = useFollowEnd(newestKey, newest?.from === 'you');

  return (
    <div
      ref={ref}
      role="log"
      aria-label={texts.name}
      tabIndex={0}
      className={styles['messages']}
      onScroll={onScroll}
    >
      {chat.messages.length === 0 && <p className={styles['empty']}>{texts.empty}</p>}
      {chat.messages.map((message, index) => (
        <Fragment key={message.id}>
          {isOfDalang(message) && !isOfDalang(chat.messages[index - 1]) && (
            <p className={styles['name']}>
              <Gunungan />
              {texts.dalang}
            </p>
          )}
          <Message message={message} />
        </Fragment>
      ))}
      {chat.isThinking && (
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
