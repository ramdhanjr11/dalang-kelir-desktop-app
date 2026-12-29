import type { ChatMessage } from '../../../shared/chat';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { joinClasses } from '../../components/join-classes';
import { useTexts } from '../../i18n/language';
import { Activity } from './Activity';
import { Answer } from './Answer';
import { AttachedFile } from './AttachedFile';
import files from './AttachedFile.module.css';
import styles from './Messages.module.css';

export function Message({ message }: { message: ChatMessage }) {
  const texts = useTexts();
  switch (message.from) {
    case 'work':
      return <Activity steps={message.steps} />;
    case 'dalang':
      return <Answer {...message} />;
    case 'you':
      return (
        <div className={joinClasses(styles['message'], styles['you'])}>
          <span className="visually-hidden">{texts.chat.you}: </span>
          {message.files && (
            <ul className={files['files']}>
              {message.files.map((name, index) => (
                <AttachedFile key={index} name={name} />
              ))}
            </ul>
          )}
          <p>{message.text}</p>
        </div>
      );
    case 'app':
      return (
        <div className={joinClasses(styles['message'], styles['app'])}>
          <p>
            {message.failure === 'over_budget'
              ? texts.chat.overBudget
              : texts.board.failures[message.failure]}
          </p>
          {message.detail && <p className={styles['detail']}>{message.detail}</p>}
          {message.failure === 'signed_out' && <ClaudeSignIn />}
        </div>
      );
  }
}
