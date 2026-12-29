import { useState } from 'react';
import {
  defaultAddresses,
  serviceAddressSchema,
  serviceSchema,
  type Service,
} from '../../../shared/account';
import type { Result } from '../../../shared/api';
import { serverSchema } from '../../../shared/server';
import { useNote } from '../../app/use-note';
import { Dialog } from '../../components/Dialog';
import { Segmented } from '../../components/Segmented';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import { ServerFields } from './ServerFields';
import { ServerForm } from './ServerForm';
import { ServiceFields, type ServiceChoice } from './ServiceFields';
import { TokenForm } from './TokenForm';

const suggestions: Record<Service, string> = {
  github: 'GitHub',
  gitlab: 'GitLab',
  ssh: '',
  other: '',
};

export function ConnectDialog({ onClose }: { onClose: () => void }) {
  const texts = useTexts().vault;
  const showNote = useNote();
  const [service, setService] = useState<Service>('github');
  const [choice, setChoice] = useState<ServiceChoice>({ address: '', scheme: 'bearer' });
  const [typedServer, setTypedServer] = useState({ host: '', port: '22', user: '' });
  // Follows the service until the user types a name.
  const [typed, setTyped] = useState<string>();
  const name = (typed ?? suggestions[service]).trim();
  const report = async (request: Promise<Result<null>>) => {
    const result = await request;
    if (result.ok) showNote((next) => next.vault.connected(name));
    return result;
  };
  const checkToken = () => {
    if (!name) return texts.nameMissing;
    const isWrong = service !== 'github' && !serviceAddressSchema.safeParse(choice.address).success;
    return isWrong ? texts.addressWrong : undefined;
  };
  const readServer = () => {
    if (!name) return texts.nameMissing;
    const server = serverSchema.safeParse({ ...typedServer, port: Number(typedServer.port) });
    return server.success ? server.data : texts.serverWrong;
  };
  const shared = (
    <>
      <Segmented
        label={texts.service}
        value={service}
        options={serviceSchema.options.map((value) => ({ value, text: texts.services[value] }))}
        onChange={(next) => {
          setService(next);
          setChoice({
            address: next === 'gitlab' ? defaultAddresses.gitlab : '',
            scheme: 'bearer',
          });
        }}
      />
      <TextField
        label={texts.name}
        maxLength={60}
        value={typed ?? suggestions[service]}
        onChange={(event) => {
          setTyped(event.target.value);
        }}
      />
    </>
  );
  return (
    <Dialog title={texts.connect} onClose={onClose}>
      {service === 'ssh' ? (
        <ServerForm
          readServer={readServer}
          submitText={texts.checkServer}
          onSubmit={(server, key) =>
            report(window.dalang.connectAccount({ service, name, server, ...key }))
          }
          onClose={onClose}
        >
          {shared}
          <ServerFields server={typedServer} onChange={setTypedServer} />
        </ServerForm>
      ) : (
        <TokenForm
          service={service}
          address={choice.address}
          submitText={texts.connectConfirm}
          onSubmit={(token) =>
            report(window.dalang.connectAccount({ service, name, token, ...choice }))
          }
          onClose={onClose}
          check={checkToken}
        >
          {shared}
          <ServiceFields service={service} choice={choice} onChange={setChoice} />
        </TokenForm>
      )}
    </Dialog>
  );
}
