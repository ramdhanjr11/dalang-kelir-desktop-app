import type { Chat } from '../../../shared/chat';
import { useFollowEnd } from '../../app/use-follow-end';
import { useTexts } from '../../i18n/language';
import { Message } from './Message';
import styles from './Messages.module.css';

export function Messages({ chat }: { chat: Chat }) {
  const texts = useTexts().chat;
  const newest = chat.messages.at(-1);
  const newestKey = `${newest?.id ?? ''} ${String(chat.isThinking)}`;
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
