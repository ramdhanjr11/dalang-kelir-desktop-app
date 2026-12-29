import { useNote } from '../../app/use-note';
import { useTexts } from '../../i18n/language';
import { ConfirmDelete } from '../../components/ConfirmDelete';

export function StartOverDialog({ onClose }: { onClose: () => void }) {
  const texts = useTexts().vault;
  const showNote = useNote();
  const startOver = async () => {
    const result = await window.dalang.startVaultOver();
    if (result.ok) showNote((next) => next.vault.startedOver);
    return result;
  };
  return (
    <ConfirmDelete
      title={texts.startOverTitle}
      confirmText={texts.confirmStartOver}
      onConfirm={startOver}
      onClose={onClose}
    >
      <p>{texts.startOverHelp}</p>
    </ConfirmDelete>
  );
}
