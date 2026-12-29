import type { Account } from '../../../shared/account';
import type { Result } from '../../../shared/api';
import { readServerAddress } from '../../../shared/server';
import { useNote } from '../../app/use-note';
import { Dialog } from '../../components/Dialog';
import { useTexts } from '../../i18n/language';
import { ServerForm } from './ServerForm';
import { TokenForm } from './TokenForm';

export function ReplaceKeyDialog({ account, onClose }: { account: Account; onClose: () => void }) {
  const texts = useTexts().vault;
  const showNote = useNote();
  const { id: accountId, name, service, address } = account;
  const report = async (request: Promise<Result<null>>) => {
    const result = await request;
    if (result.ok) showNote((next) => next.vault.replaced(name));
    return result;
  };
  const shared = { submitText: texts.replace, onClose };
  return (
    <Dialog title={texts.replaceOf(name)} onClose={onClose}>
      {service === 'ssh' ? (
        <ServerForm
          {...shared}
          submitText={texts.checkServer}
          readServer={() => readServerAddress(address)}
          onSubmit={(_server, key) => report(window.dalang.replaceServerKey({ accountId, ...key }))}
        >
          <p>{texts.replaceServerHelp}</p>
        </ServerForm>
      ) : (
        <TokenForm
          {...shared}
          service={service}
          address={address}
          onSubmit={(token) => report(window.dalang.replaceKey({ accountId, token }))}
        >
          <p>{texts.replaceHelp}</p>
        </TokenForm>
      )}
    </Dialog>
  );
}
