import { useState } from 'react';
import { useReport } from '../app/use-note';
import { useTexts } from '../i18n/language';
import { Button } from './Button';

/** Opens the official sign-in of Claude Code, and says how it went. */
export function ClaudeSignIn() {
  const texts = useTexts().claude;
  const report = useReport();
  const [isBusy, setIsBusy] = useState(false);
  const signIn = async () => {
    setIsBusy(true);
    const result = await window.dalang.signInToClaude();
    setIsBusy(false);
    report(result, ({ claude }) => claude.signedIn);
  };
  return (
    <>
      <Button disabled={isBusy} onClick={() => void signIn()}>
        {isBusy ? texts.waiting : texts.signIn}
      </Button>
      {isBusy && <p aria-live="polite">{texts.help}</p>}
    </>
  );
}
