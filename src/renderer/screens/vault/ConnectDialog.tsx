import { useState } from 'react';
import { defaultAddresses, serviceAddressSchema, serviceSchema } from '../../../shared/account';
import { useNote } from '../../app/use-note';
import { Dialog } from '../../components/Dialog';
import { Segmented } from '../../components/Segmented';
import { TextField } from '../../components/TextField';
import { hostNames } from '../../components/source-text';
import { useTexts } from '../../i18n/language';
import { ServiceFields, type ServiceChoice } from './ServiceFields';
import { TokenForm } from './TokenForm';

const first: ServiceChoice = { service: 'github', address: '', scheme: 'bearer' };

export function ConnectDialog({ onClose }: { onClose: () => void }) {
  const texts = useTexts().vault;
  const showNote = useNote();
  const [choice, setChoice] = useState(first);
  // Follows the service until the user types a name.
  const [typed, setTyped] = useState<string>();
  const { service, address, scheme } = choice;
  const suggested = service === 'other' ? '' : hostNames[service];
  const name = (typed ?? suggested).trim();
  const connect = async (token: string) => {
    const account = { name, token, address, scheme, service };
    const result = await window.dalang.connectAccount(account);
    if (result.ok) showNote((next) => next.vault.connected(name));
    return result;
  };
  const check = () => {
    if (!name) return texts.nameMissing;
    const needsAddress = service !== 'github';
    return needsAddress && !serviceAddressSchema.safeParse(address).success
      ? texts.addressWrong
      : undefined;
  };
  return (
    <Dialog title={texts.connect} onClose={onClose}>
      <TokenForm
        service={service}
        address={address}
        submitText={texts.connectConfirm}
        onSubmit={connect}
        onClose={onClose}
        check={check}
      >
        <Segmented
          label={texts.service}
          value={service}
          options={serviceSchema.options.map((value) => ({ value, text: texts.services[value] }))}
          onChange={(next) => {
            const known = next === 'gitlab' ? defaultAddresses.gitlab : '';
            setChoice({ ...first, service: next, address: known });
          }}
        />
        <TextField
          label={texts.name}
          maxLength={60}
          value={typed ?? suggested}
          onChange={(event) => {
            setTyped(event.target.value);
          }}
        />
        <ServiceFields choice={choice} onChange={setChoice} />
      </TokenForm>
    </Dialog>
  );
}
