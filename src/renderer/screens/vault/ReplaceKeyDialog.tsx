import type { Account } from '../../../shared/account';
import { useNote } from '../../app/use-note';
import { Dialog } from '../../components/Dialog';
import { useTexts } from '../../i18n/language';
import { TokenForm } from './TokenForm';

export function ReplaceKeyDialog({ account, onClose }: { account: Account; onClose: () => void }) {
  const texts = useTexts().vault;
  const showNote = useNote();
  const { id: accountId, name, service, address } = account;
  const replace = async (token: string) => {
    const result = await window.dalang.replaceKey({ accountId, token });
    if (result.ok) showNote((next) => next.vault.replaced(name));
    return result;
  };
  return (
    <Dialog title={texts.replaceOf(name)} onClose={onClose}>
      <TokenForm
        service={service}
        address={address}
        submitText={texts.replace}
        onSubmit={replace}
        onClose={onClose}
      >
        <p>{texts.replaceHelp}</p>
      </TokenForm>
    </Dialog>
  );
}
