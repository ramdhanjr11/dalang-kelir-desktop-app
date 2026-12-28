import type { Task } from '../../../shared/board';
import { Select } from '../../components/Select';
import { TextField } from '../../components/TextField';
import { useLanguage, useTexts } from '../../i18n/language';
import { describeDays, EVERY_DAY, WEEKDAYS } from './describe-plan';
import type { PlanFields } from './read-plan';

interface PlanInputsProps {
  fields: PlanFields;
  /** Tasks that can be scheduled. */
  todos: Task[];
  /** Tasks it can start after. */
  others: Task[];
  onChange: (change: Partial<PlanFields>) => void;
}

const dayChoices = [EVERY_DAY, WEEKDAYS, '1', '2', '3', '4', '5', '6', '0'];
const toOptions = (tasks: Task[]) => tasks.map(({ id, title }) => ({ value: id, text: title }));

export function PlanInputs({ fields, todos, others, onChange }: PlanInputsProps) {
  const texts = useTexts().schedule;
  const { language } = useLanguage();
  const { kind } = fields;
  if (kind !== 'repeat' && todos.length === 0) return <p>{texts.noTasks}</p>;
  const time = (
    <TextField
      label={texts.time}
      type="time"
      value={fields.time}
      onChange={(event) => {
        onChange({ time: event.target.value });
      }}
    />
  );
  if (kind === 'repeat') {
    return (
      <>
        <TextField
          label={texts.newTask}
          value={fields.title}
          maxLength={200}
          onChange={(event) => {
            onChange({ title: event.target.value });
          }}
        />
        <Select
          label={texts.days}
          value={fields.days}
          options={dayChoices.map((days) => ({
            value: days,
            text: describeDays(days, texts, language),
          }))}
          onChange={(days) => {
            onChange({ days });
          }}
        />
        {time}
      </>
    );
  }
  return (
    <>
      <Select
        label={texts.task}
        value={fields.taskId}
        options={toOptions(todos)}
        onChange={(taskId) => {
          onChange({ taskId });
        }}
      />
      {kind === 'after' ? (
        <Select
          label={texts.afterTask}
          value={fields.afterTaskId}
          options={toOptions(others)}
          onChange={(afterTaskId) => {
            onChange({ afterTaskId });
          }}
        />
      ) : (
        <>
          <TextField
            label={texts.date}
            type="date"
            value={fields.date}
            onChange={(event) => {
              onChange({ date: event.target.value });
            }}
          />
          {time}
        </>
      )}
    </>
  );
}
