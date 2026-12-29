import type { TaskWords } from '../../../shared/edit-requests';
import { TextArea } from '../../components/TextArea';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';

interface TaskWordFieldsProps {
  words: TaskWords;
  error: string;
  onChange: (words: TaskWords) => void;
}

/** What a task is called and what it says. */
export function TaskWordFields({ words, error, onChange }: TaskWordFieldsProps) {
  const texts = useTexts().board;
  return (
    <>
      <TextField
        label={texts.taskTitle}
        value={words.title}
        maxLength={200}
        error={error}
        onChange={(event) => {
          onChange({ ...words, title: event.target.value });
        }}
      />
      <TextArea
        rows={4}
        hint=""
        label={texts.description}
        value={words.description}
        maxLength={5_000}
        onChange={(event) => {
          onChange({ ...words, description: event.target.value });
        }}
      />
    </>
  );
}
