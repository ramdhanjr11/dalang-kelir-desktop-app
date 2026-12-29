import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './ComputersScreen.module.css';
import { LeaveButton } from './LeaveButton';
import { StatePanel } from './StatePanel';
import { useSignIn } from './use-sign-in';
import { WaitForSignIn } from './WaitForSignIn';

export function SignedOutPanel() {
  const texts = useTexts().computers;
  const { error, isBusy, run } = useSignIn();
  return (
    <StatePanel title={texts.signedOut} help={texts.signedOutHelp}>
      {error && <p role="alert">{error}</p>}
      {isBusy ? (
        <WaitForSignIn />
      ) : (
        <div className={styles['actions']}>
          <Button variant="primary" onClick={() => void run(() => window.dalang.signInAgain())}>
            {texts.signIn}
          </Button>
          <LeaveButton />
        </div>
      )}
    </StatePanel>
  );
}
