import { useState, type SyntheticEvent } from 'react';
import type { Task } from '../../../shared/board';
import { dayOf } from '../../../shared/day';
import { Button } from '../../components/Button';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';
import { WEEKDAYS } from './describe-plan';
import { PlanInputs } from './PlanInputs';
import { readPlan, type PlanFields } from './read-plan';

interface ScheduleFormProps {
  projectId: string;
  tasks: Task[];
}

export function ScheduleForm({ projectId, tasks }: ScheduleFormProps) {
  const texts = useTexts();
  const { schedule } = texts;
  const todos = tasks.filter(({ status }) => status === 'todo');
  const [error, setError] = useState('');
  const [entered, setEntered] = useState<PlanFields>(() => ({
    kind: 'once',
    taskId: '',
    afterTaskId: '',
    title: '',
    date: dayOf(new Date()),
    time: '09:00',
    days: WEEKDAYS,
  }));
  // A task can start or finish while the form is open.
  const pick = (options: Task[], id: string) =>
    options.some((task) => task.id === id) ? id : (options[0]?.id ?? '');
  const taskId = pick(todos, entered.taskId);
  const others = tasks.filter(({ id }) => id !== taskId);
  const fields = { ...entered, taskId, afterTaskId: pick(others, entered.afterTaskId) };

  const save = async (event: SyntheticEvent) => {
    event.preventDefault();
    const plan = readPlan(fields, new Date());
    if (typeof plan === 'string') {
      setError(schedule[plan]);
      return;
    }
    const result = await window.dalang.addSchedule({ projectId, plan });
    setError(result.ok ? '' : texts.refusals[result.reason]);
    if (result.ok) setEntered({ ...fields, title: '' });
  };
  return (
    <form className={styles['form']} onSubmit={(event) => void save(event)}>
      <Segmented
        label={schedule.kind}
        value={fields.kind}
        options={(['once', 'repeat', 'after'] as const).map((kind) => ({
          value: kind,
          text: schedule.kinds[kind],
        }))}
        onChange={(kind) => {
          setEntered({ ...fields, kind });
          setError('');
        }}
      />
      <PlanInputs
        fields={fields}
        todos={todos}
        others={others}
        onChange={(change) => {
          setEntered({ ...fields, ...change });
          setError('');
        }}
      />
      <p aria-live="polite">{error}</p>
      <Button type="submit" variant="primary">
        {schedule.save}
      </Button>
    </form>
  );
}
