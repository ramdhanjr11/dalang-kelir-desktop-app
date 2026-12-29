import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { Dialog } from '../../components/Dialog';
import form from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';

export function StartOverDialog({ onClose }: { onClose: () => void }) {
  const texts = useTexts();
  const { vault } = texts;
  const showNote = useNote();
  const startOver = async () => {
    const result = await window.dalang.startVaultOver();
    showNote((next) => (result.ok ? next.vault.startedOver : next.refusals[result.reason]));
    if (result.ok) onClose();
  };
  return (
    <Dialog title={vault.startOverTitle} onClose={onClose}>
      <div className={form['form']}>
        <p>{vault.startOverHelp}</p>
        <div className={form['actions']}>
          <Button onClick={onClose}>{texts.close}</Button>
          <Button variant="danger" onClick={() => void startOver()}>
            {vault.confirmStartOver}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
