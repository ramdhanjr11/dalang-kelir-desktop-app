import { useState, type SyntheticEvent } from 'react';
import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './AnswerForm.module.css';
import { useTaskRequest, type TaskControlProps } from './use-task-request';

export function AnswerForm(props: TaskControlProps) {
  const { projectId, task } = props;
  const texts = useTexts().board;
  const send = useTaskRequest(props);
  const [message, setMessage] = useState('');
  const [isMissing, setIsMissing] = useState(false);

  const answer = (event: SyntheticEvent) => {
    event.preventDefault();
    setIsMissing(!message.trim());
    if (!message.trim()) return;
    const request = window.dalang.startTask({ projectId, taskId: task.id, message });
    void send(request, ({ board }) => board.started(task.title));
  };

  return (
    <form className={styles['form']} onSubmit={answer}>
      <TextField
        label={texts.answer}
        value={message}
        maxLength={5_000}
        error={isMissing ? texts.answerMissing : undefined}
        onChange={(event) => {
          setMessage(event.target.value);
          setIsMissing(false);
        }}
      />
      <Button type="submit" variant="primary">
        {texts.sendAnswer}
      </Button>
    </form>
  );
}
