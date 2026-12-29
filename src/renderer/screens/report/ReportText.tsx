import { Button } from '../../components/Button';
import { TextArea } from '../../components/TextArea';
import { useTexts } from '../../i18n/language';
import styles from './ReportGroups.module.css';

interface ReportTextProps {
  name: string;
  /** As it was saved. */
  text: string;
  /** What the user typed since then. */
  draft: string | undefined;
  onDraft: (draft: string) => void;
  onSave: (text: string) => void;
  onRemove: () => void;
}

/** The complete text of one project. The user can change it, and it is saved when they leave it. */
export function ReportText({ name, text, draft, onDraft, onSave, onRemove }: ReportTextProps) {
  const texts = useTexts().report;
  const value = draft ?? text;
  return (
    <div className={styles['text']}>
      <TextArea
        label={texts.textOf(name)}
        hint=""
        isFull
        value={value}
        maxLength={20_000}
        onChange={(event) => {
          onDraft(event.target.value);
        }}
        onBlur={() => {
          if (value.trim() && value.trim() !== text) onSave(value);
        }}
      />
      <Button onClick={onRemove}>{texts.simpleList}</Button>
    </div>
  );
}
