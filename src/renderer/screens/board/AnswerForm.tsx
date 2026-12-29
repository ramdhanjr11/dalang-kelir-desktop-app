import { useState } from 'react';
import { AnswerFields } from './AnswerFields';
import { useTaskRequest, type TaskControlProps } from './use-task-request';

export function AnswerForm(props: TaskControlProps) {
  const { projectId, task } = props;
  const send = useTaskRequest(props);
  const [message, setMessage] = useState('');

  return (
    <AnswerFields
      options={task.options}
      text={message}
      onWrite={setMessage}
      onAnswer={(answer) => {
        const request = window.dalang.startTask({ projectId, taskId: task.id, message: answer });
        void send(request, ({ board }) => board.started(task.title));
      }}
    />
  );
}
