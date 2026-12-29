import type { Service, SignInScheme } from '../../../shared/account';
import { Segmented } from '../../components/Segmented';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';

export interface ServiceChoice {
  service: Service;
  address: string;
  scheme: SignInScheme;
}

interface ServiceFieldsProps {
  choice: ServiceChoice;
  onChange: (choice: ServiceChoice) => void;
}

/** Where a service is and how it wants the key. GitHub needs neither. */
export function ServiceFields({ choice, onChange }: ServiceFieldsProps) {
  const texts = useTexts().vault;
  const { service, address, scheme } = choice;
  if (service === 'github') return null;
  return (
    <>
      <TextField
        label={texts.address}
        type="url"
        maxLength={300}
        value={address}
        onChange={(event) => {
          onChange({ ...choice, address: event.target.value });
        }}
      />
      {service === 'other' && (
        <Segmented
          label={texts.scheme}
          value={scheme}
          options={[
            { value: 'bearer', text: texts.schemes.bearer },
            { value: 'basic', text: texts.schemes.basic },
          ]}
          onChange={(next) => {
            onChange({ ...choice, scheme: next });
          }}
        />
      )}
    </>
  );
}
