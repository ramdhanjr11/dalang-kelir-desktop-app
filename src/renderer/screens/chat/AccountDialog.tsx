import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { Dialog } from '../../components/Dialog';
import { useTexts } from '../../i18n/language';
import styles from './Composer.module.css';

interface AccountDialogProps {
  projectId: string;
  onClose: () => void;
}

/** Signing in stays in Claude Code. Here only the conversation moves to a new session. */
export function AccountDialog({ projectId, onClose }: AccountDialogProps) {
  const texts = useTexts().chat;
  const showNote = useNote();
  const goOn = async () => {
    const result = await window.dalang.handOverChat({ projectId });
    showNote(({ refusals, rules }) =>
      result.ok ? rules.newSessionReady : refusals[result.reason],
    );
    onClose();
  };
  return (
    <Dialog title={texts.accountTitle} onClose={onClose}>
      <p className={styles['help']}>{texts.accountHelp}</p>
      <ClaudeSignIn />
      <Button variant="primary" onClick={() => void goOn()}>
        {texts.accountGo}
      </Button>
    </Dialog>
  );
}
