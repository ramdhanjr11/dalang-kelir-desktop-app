import { useTexts } from '../i18n/language';
import { Button } from './Button';
import { GlassPanel } from './GlassPanel';
import styles from './LoadMessage.module.css';

interface LoadMessageProps {
  status: 'loading' | 'error';
  onRetry: () => Promise<void>;
}

export function LoadMessage({ status, onRetry }: LoadMessageProps) {
  const texts = useTexts();
  if (status === 'loading') {
    return (
      <GlassPanel className={styles['message']}>
        <p role="status">{texts.loading}</p>
      </GlassPanel>
    );
  }
  return (
    <GlassPanel className={styles['message']} role="alert">
      <h1>{texts.loadFailed}</h1>
      <p>{texts.loadFailedHelp}</p>
      <Button variant="primary" onClick={() => void onRetry()}>
        {texts.tryAgain}
      </Button>
    </GlassPanel>
  );
}
