import { useState, type SyntheticEvent } from 'react';
import type { AnswerOption } from '../../../shared/agent';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './AnswerFields.module.css';

interface AnswerFieldsProps {
  options?: AnswerOption[] | undefined;
  text: string;
  onWrite: (text: string) => void;
  onAnswer: (answer: string) => void;
}

/** Answers a question with one of the suggestions or in your own words. */
export function AnswerFields({ options = [], text, onWrite, onAnswer }: AnswerFieldsProps) {
  const texts = useTexts().board;
  const [isMissing, setIsMissing] = useState(false);
  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    setIsMissing(!text.trim());
    if (text.trim()) onAnswer(text.trim());
  };
  return (
    <div className={styles['answers']}>
      {options.length > 0 && (
        <fieldset className={styles['options']}>
          <legend>{texts.chooseAnswer}</legend>
          {options.map(({ label, detail, isBest }) => (
            <button
              key={label}
              type="button"
              className={styles['option']}
              onClick={() => {
                onAnswer(label);
              }}
            >
              <span className={styles['words']}>
                <span className={styles['label']}>{label}</span>
                <span className={styles['detail']}>{detail}</span>
              </span>
              {isBest && <span className={styles['best']}>{texts.suggested}</span>}
            </button>
          ))}
        </fieldset>
      )}
      <form className={styles['form']} onSubmit={submit}>
        <TextField
          label={options.length > 0 ? texts.ownAnswer : texts.answer}
          value={text}
          maxLength={5_000}
          error={isMissing ? texts.answerMissing : undefined}
          onChange={(event) => {
            onWrite(event.target.value);
            setIsMissing(false);
          }}
        />
        <Button type="submit" variant={options.length > 0 ? 'normal' : 'primary'}>
          {texts.sendAnswer}
        </Button>
      </form>
    </div>
  );
}
