import { useState } from 'react';
import type { Task } from '../../../shared/board';
import { useLanguage, useTexts } from '../../i18n/language';
import type { Decision } from './BoardScreen';
import { createSampleBoard } from './sample-board';

function applyDecision(task: Task, decision: Decision | undefined): Task {
  if (task.status !== 'needs_you' || !decision) return task;
  if (decision === 'approve') return { ...task, status: 'done' };
  const total = task.steps?.total ?? 1;
  return { ...task, status: 'running', steps: { done: total - 1, total } };
}

/** Lets you try the Board. Nothing is saved and no action runs. */
export function useSampleBoard() {
  const { language } = useLanguage();
  const texts = useTexts().board;
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [lastId, setLastId] = useState<string>();

  const sample = createSampleBoard(language);
  const tasks = sample.tasks.map((task) => applyDecision(task, decisions[task.id]));
  const last = tasks.find((task) => task.id === lastId);

  const describeLast = () => {
    if (!last) return '';
    if (last.status === 'done') return texts.approved(last.title);
    return texts.reworking(last.agent ?? 'Dalang', last.title);
  };

  const decide = (task: Task, decision: Decision) => {
    setDecisions((current) => ({ ...current, [task.id]: decision }));
    setLastId(task.id);
  };

  return { board: { ...sample, tasks }, decide, note: describeLast() };
}
