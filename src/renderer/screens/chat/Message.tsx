import type { ChatMessage } from '../../../shared/chat';
import { joinClasses } from '../../components/join-classes';
import { useTexts } from '../../i18n/language';
import { Activity } from './Activity';
import { Answer } from './Answer';
import styles from './Messages.module.css';

export function Message({ message }: { message: ChatMessage }) {
  const texts = useTexts();
  switch (message.from) {
    case 'work':
      return <Activity steps={message.steps} />;
    case 'dalang':
      return <Answer text={message.text} />;
    case 'you':
      return (
        <div className={joinClasses(styles['message'], styles['you'])}>
          <span className="visually-hidden">{texts.chat.you}: </span>
          <p>{message.text}</p>
        </div>
      );
    case 'app':
      return (
        <div className={joinClasses(styles['message'], styles['app'])}>
          <p>{texts.board.failures[message.failure]}</p>
          {message.detail && <p className={styles['detail']}>{message.detail}</p>}
        </div>
      );
  }
}
