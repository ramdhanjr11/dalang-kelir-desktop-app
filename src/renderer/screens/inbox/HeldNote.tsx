import { useHeldAnswer } from '../../app/use-held-answer';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './InboxScreen.module.css';

/** Keeps its place on the page while empty, so nothing moves and screen readers notice it. */
export function HeldNote({ onUndone }: { onUndone: (itemId: string) => void }) {
  const texts = useTexts().inbox;
  const { held, undo } = useHeldAnswer();
  return (
    <div className={styles['held']}>
      <p aria-live="polite">{held && texts.held(held.title)}</p>
      {held && (
        <Button
          onClick={() => {
            undo();
            onUndone(held.itemId);
          }}
        >
          {texts.undo}
        </Button>
      )}
    </div>
  );
}
