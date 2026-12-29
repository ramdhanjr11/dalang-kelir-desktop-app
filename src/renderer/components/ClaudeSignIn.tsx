import { useState } from 'react';
import { useNote } from '../app/use-note';
import { useTexts } from '../i18n/language';
import { Button } from './Button';

/** Opens the official sign-in of Claude Code, and says how it went. */
export function ClaudeSignIn() {
  const texts = useTexts().claude;
  const showNote = useNote();
  const [isBusy, setIsBusy] = useState(false);
  const signIn = async () => {
    setIsBusy(true);
    const result = await window.dalang.signInToClaude();
    setIsBusy(false);
    showNote(({ claude, refusals }) => (result.ok ? claude.signedIn : refusals[result.reason]));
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
