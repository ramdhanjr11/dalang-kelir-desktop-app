import { useLayoutEffect, useRef } from 'react';
import type { Chat } from '../../../shared/chat';
import { useTexts } from '../../i18n/language';
import { Message } from './Message';
import styles from './Messages.module.css';

/** How close to the end still counts as reading the newest message. */
const NEAR_END = 120;

export function Messages({ chat }: { chat: Chat }) {
  const texts = useTexts().chat;
  const ref = useRef<HTMLDivElement>(null);
  const isAtEnd = useRef(true);
  const newest = chat.messages.at(-1);

  // Follows the conversation, but never pulls the user away from an older message.
  useLayoutEffect(() => {
    const list = ref.current;
    if (list && (isAtEnd.current || newest?.from === 'you')) list.scrollTop = list.scrollHeight;
  }, [newest?.id, newest?.from, chat.isThinking]);

  return (
    <div
      ref={ref}
      role="log"
      aria-label={texts.name}
      tabIndex={0}
      className={styles['messages']}
      onScroll={({ currentTarget: { scrollHeight, scrollTop, clientHeight } }) => {
        isAtEnd.current = scrollHeight - scrollTop - clientHeight < NEAR_END;
      }}
    >
      {chat.messages.length === 0 && <p className={styles['empty']}>{texts.empty}</p>}
      {chat.messages.map((message) => (
        <Message key={message.id} message={message} />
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
