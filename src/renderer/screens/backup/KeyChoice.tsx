import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import styles from './Keys.module.css';

interface KeyChoiceProps {
  hasKeys: boolean;
  onChange: (hasKeys: boolean) => void;
}

/** Keys only go in or out of a backup when the user chooses it here. */
export function KeyChoice({ hasKeys, onChange }: KeyChoiceProps) {
  const texts = useTexts().backup;
  return (
    <div className={styles['choice']}>
      <p>{texts.keys}</p>
      <Segmented
        label={texts.keys}
        value={hasKeys ? 'include' : 'leave'}
        options={[
          { value: 'leave', text: texts.leaveKeys },
          { value: 'include', text: texts.includeKeys },
        ]}
        onChange={(value) => {
          onChange(value === 'include');
        }}
      />
    </div>
  );
}
