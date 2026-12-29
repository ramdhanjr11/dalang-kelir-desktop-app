import { useState } from 'react';
import type { RefusalReason } from '../../../shared/api';
import { defaultRules } from '../../../shared/rules';
import type { Work } from '../../../shared/work';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { Dialog } from '../../components/Dialog';
import { ModelSelect } from '../../components/ModelSelect';
import { useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';

interface HandOverDialogProps {
  projectId: string;
  work: Work;
  onClose: () => void;
}

export function HandOverDialog({ projectId, work, onClose }: HandOverDialogProps) {
  const texts = useTexts();
  const { handOver } = texts.work;
  const [model, setModel] = useState(work.model ?? defaultRules.dalangModel);
  const [isBusy, setIsBusy] = useState(false);
  const [refusal, setRefusal] = useState<RefusalReason>();

  const start = async () => {
    setIsBusy(true);
    const result = await window.dalang.handOverTask({ projectId, taskId: work.task.id, model });
    setIsBusy(false);
    if (result.ok) onClose();
    else setRefusal(result.reason);
  };
  return (
    <Dialog title={handOver.open} onClose={onClose}>
      <div className={styles['form']}>
        <p>{handOver.help}</p>
        <ModelSelect label={handOver.model} value={model} onChange={setModel} />
        <p>{handOver.account}</p>
        <ClaudeSignIn />
        <p aria-live="polite">{refusal && texts.refusals[refusal]}</p>
        <div className={styles['actions']}>
          <CloseButton>{texts.close}</CloseButton>
          <Button variant="primary" disabled={isBusy} onClick={() => void start()}>
            {handOver.start}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
