import { useState } from 'react';
import type { RefusalReason } from '../../../shared/api';
import type { Task } from '../../../shared/board';
import type { Action } from '../../../shared/permission';
import { useNote } from '../../app/use-note';
import { DecisionBanner } from '../../components/DecisionBanner';
import { useTexts } from '../../i18n/language';
import { DenyDialog } from './DenyDialog';

interface PendingDecisionProps {
  projectId: string;
  task: Task;
  action: Action;
}

export function PendingDecision({ projectId, task, action }: PendingDecisionProps) {
  const texts = useTexts();
  const showNote = useNote();
  const [refusal, setRefusal] = useState<RefusalReason>();
  const [isDenying, setIsDenying] = useState(false);
  const agent = task.agent ?? '';

  const decide = async (isApproved: boolean, message?: string) => {
    const answer = { projectId, taskId: task.id, actionId: action.id, isApproved };
    const result = await window.dalang.decideAction({ ...answer, ...(message && { message }) });
    setIsDenying(false);
    if (!result.ok) {
      setRefusal(result.reason);
      return;
    }
    showNote(({ board }) => (isApproved ? board.allowed(agent) : board.denied(agent)));
  };

  return (
    <>
      <DecisionBanner
        action={action}
        agent={agent}
        taskTitle={task.title}
        problem={refusal && texts.refusals[refusal]}
        onApprove={() => void decide(true)}
        onDeny={() => {
          setIsDenying(true);
        }}
      />
      {isDenying && (
        <DenyDialog
          onDeny={(message) => void decide(false, message)}
          onClose={() => {
            setIsDenying(false);
          }}
        />
      )}
    </>
  );
}
