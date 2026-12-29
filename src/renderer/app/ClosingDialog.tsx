import { useEffect, useState } from 'react';
import { Button } from '../components/Button';
import { Dialog } from '../components/Dialog';
import form from '../components/Form.module.css';
import { useLanguage, useTexts } from '../i18n/language';

/** Asks what should happen to working agents when the window closes. */
export function ClosingDialog() {
  const { closing, cancel } = useTexts();
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  useEffect(
    () =>
      window.dalang.onClosing(() => {
        setIsOpen(true);
      }),
    [],
  );
  if (!isOpen) return null;
  const close = () => {
    setIsOpen(false);
  };
  const answer = (keepWorking: boolean) => {
    close();
    void window.dalang.closeApp({ keepWorking, language });
  };
  return (
    <Dialog title={closing.title} onClose={close}>
      <div className={form['form']}>
        <p>{closing.help}</p>
        <div className={form['actions']}>
          <Button onClick={close}>{cancel}</Button>
          <Button
            variant="danger"
            onClick={() => {
              answer(false);
            }}
          >
            {closing.stop}
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              answer(true);
            }}
          >
            {closing.keep}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
