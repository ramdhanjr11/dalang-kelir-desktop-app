import type { Account } from '../../../shared/account';
import { useNote } from '../../app/use-note';
import { useTexts } from '../../i18n/language';
import { ConfirmDelete } from '../../components/ConfirmDelete';

interface DisconnectDialogProps {
  account: Account;
  /** The projects that lose access. */
  users: string[];
  onClose: () => void;
}

export function DisconnectDialog({ account, users, onClose }: DisconnectDialogProps) {
  const texts = useTexts().vault;
  const showNote = useNote();
  const { id: accountId, name } = account;
  const disconnect = async () => {
    const result = await window.dalang.disconnectAccount({ accountId });
    if (result.ok) showNote((next) => next.vault.disconnected(name));
    return result;
  };
  return (
    <ConfirmDelete
      title={texts.disconnectTitle(name)}
      confirmText={texts.disconnect}
      onConfirm={disconnect}
      onClose={onClose}
    >
      <p>{texts.loses(users)}</p>
      <p>{texts.disconnectHelp}</p>
    </ConfirmDelete>
  );
}
