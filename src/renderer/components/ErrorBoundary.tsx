import { Component, type ReactNode } from 'react';
import { useTexts } from '../i18n/language';
import { Button } from './Button';
import { GlassPanel } from './GlassPanel';
import styles from './LoadMessage.module.css';

function BrokenMessage({ onRetry }: { onRetry: () => void }) {
  const texts = useTexts();
  return (
    <GlassPanel className={styles['message']} role="alert">
      <h1>{texts.broken.title}</h1>
      <p>{texts.broken.help}</p>
      <Button variant="primary" onClick={onRetry}>
        {texts.tryAgain}
      </Button>
    </GlassPanel>
  );
}

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Called before the content is drawn again. */
  onRetry?: () => void;
}

/** Shows a message in place of a part that failed, so the rest of the app stays. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { hasFailed: boolean }> {
  override state = { hasFailed: false };

  static getDerivedStateFromError() {
    return { hasFailed: true };
  }

  readonly #retry = () => {
    this.props.onRetry?.();
    this.setState({ hasFailed: false });
  };

  override render() {
    return this.state.hasFailed ? <BrokenMessage onRetry={this.#retry} /> : this.props.children;
  }
}
