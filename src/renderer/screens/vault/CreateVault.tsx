import { useNote } from '../../app/use-note';
import { NewPasswordForm } from '../../components/NewPasswordForm';
import { useTexts } from '../../i18n/language';
import styles from './VaultScreen.module.css';

export function CreateVault() {
  const { vault, refusals } = useTexts();
  const showNote = useNote();
  const create = async (password: string) => {
    const result = await window.dalang.createVault({ password });
    if (!result.ok) return refusals[result.reason];
    showNote((next) => next.vault.created);
    return undefined;
  };
  return (
    <NewPasswordForm submitText={vault.create} onSubmit={create} help={vault.emptyWarning}>
      <h2 className={styles['name']}>{vault.empty}</h2>
      <p>{vault.emptyHelp}</p>
    </NewPasswordForm>
  );
}
