import { Button } from '../../components/Button';
import form from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';

export function WaitForSignIn() {
  const { computers, cancel } = useTexts();
  return (
    <div className={form['form']}>
      <p role="status">{computers.waiting}</p>
      <div className={form['actions']}>
        <Button onClick={() => void window.dalang.cancelSignIn()}>{cancel}</Button>
      </div>
    </div>
  );
}
