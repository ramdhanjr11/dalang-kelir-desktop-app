import { useState } from 'react';
import { Button } from '../../components/Button';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { KeyForm } from './KeyForm';
import { StatePanel } from './StatePanel';

const GOOGLE_CLOUD = 'https://console.cloud.google.com/auth/clients?project=dalang-kelir';

export function SetUpPanel() {
  const texts = useTexts().computers;
  const [way, setWay] = useState<'first' | 'another'>('first');
  return (
    <StatePanel title={texts.setUp}>
      <Segmented
        label={texts.way}
        options={[
          { value: 'first', text: texts.first },
          { value: 'another', text: texts.another },
        ]}
        value={way}
        onChange={setWay}
      />
      {way === 'first' ? (
        <KeyForm
          key="first"
          label={texts.secret}
          help={texts.secretHelp}
          missing={texts.secretMissing}
          submitText={texts.signIn}
          opensBrowser
          onSubmit={(secret) => window.dalang.startSync({ secret })}
        >
          <Button onClick={() => void window.dalang.openLink({ url: GOOGLE_CLOUD })}>
            {texts.openGoogle}
          </Button>
        </KeyForm>
      ) : (
        <KeyForm
          key="another"
          label={texts.recoveryKey}
          help={texts.recoveryKeyHelp}
          missing={texts.recoveryKeyMissing}
          submitText={texts.signIn}
          opensBrowser
          onSubmit={(recoveryKey) => window.dalang.joinSync({ recoveryKey })}
        />
      )}
    </StatePanel>
  );
}
