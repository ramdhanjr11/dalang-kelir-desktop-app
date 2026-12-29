import { useTexts } from '../../i18n/language';
import styles from './Composer.module.css';

export function Suggestions({ onChoose }: { onChoose: (text: string) => void }) {
  return (
    <div className={styles['suggestions']}>
      {useTexts().chat.suggestions.map((suggestion) => (
        <button
          key={suggestion}
          type="button"
          onClick={() => {
            onChoose(suggestion);
          }}
        >
          {suggestion}
        </button>
      ))}
    </div>
  );
}
