import type { ChatMessage } from '../../../shared/chat';
import { joinClasses } from '../../components/join-classes';
import { useTexts } from '../../i18n/language';
import styles from './Messages.module.css';

export function Message({ message }: { message: ChatMessage }) {
  const texts = useTexts();
  if (message.from === 'app') {
    return (
      <div className={joinClasses(styles['message'], styles['app'])}>
        <p>{texts.board.failures[message.failure]}</p>
        {message.detail && <p className={styles['detail']}>{message.detail}</p>}
      </div>
    );
  }
  return (
    <div className={joinClasses(styles['message'], styles[message.from])}>
      <span className="visually-hidden">{texts.chat[message.from]}: </span>
      <p>{message.text}</p>
    </div>
  );
}
