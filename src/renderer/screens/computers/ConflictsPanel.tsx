import { useLoaded } from '../../app/use-loaded';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './ComputersScreen.module.css';
import { StatePanel } from './StatePanel';

const load = () => window.dalang.getConflicts();

/** Shown until the user has checked them, also while sync does not work. */
export function ConflictsPanel() {
  const texts = useTexts().computers;
  const { state } = useLoaded(load);
  if (state.status !== 'ready' || state.value.length === 0) return null;
  return (
    <StatePanel title={texts.conflicts} help={texts.conflictsHelp}>
      <ul className={styles['list']}>
        {state.value.map(({ about, projectName, taskTitle = '', usedFrom }, index) => (
          <li key={index}>
            <strong>{texts.about[about](projectName, taskTitle)}</strong>
            <p>{texts.usedFrom(usedFrom)}</p>
          </li>
        ))}
      </ul>
      <div className={styles['actions']}>
        <Button onClick={() => void window.dalang.hideConflicts()}>{texts.understood}</Button>
      </div>
    </StatePanel>
  );
}
