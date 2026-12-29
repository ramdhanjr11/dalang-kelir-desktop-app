import { useState, type ReactNode } from 'react';
import type { RefusalReason, Result } from '../../../shared/api';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import form from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';

interface ConfirmDeleteProps {
  title: string;
  confirmText: string;
  onConfirm: () => Promise<Result<null>>;
  onClose: () => void;
  /** What is lost. */
  children: ReactNode;
}

/** Asks before something is deleted that does not come back. */
export function ConfirmDelete(props: ConfirmDeleteProps) {
  const { title, confirmText, onConfirm, onClose, children } = props;
  const { close, refusals } = useTexts();
  const [refusal, setRefusal] = useState<RefusalReason>();
  const confirm = async () => {
    const result = await onConfirm();
    if (result.ok) onClose();
    else setRefusal(result.reason);
  };
  return (
    <Dialog title={title} onClose={onClose}>
      <div className={form['form']}>
        {children}
        {refusal && <p role="alert">{refusals[refusal]}</p>}
        <div className={form['actions']}>
          <Button onClick={onClose}>{close}</Button>
          <Button variant="danger" onClick={() => void confirm()}>
            {confirmText}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
