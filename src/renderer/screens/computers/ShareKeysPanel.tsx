import { useNote } from '../../app/use-note';
import { GlassPanel } from '../../components/GlassPanel';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import styles from './ComputersScreen.module.css';

export function ShareKeysPanel({ isOn }: { isOn: boolean }) {
  const texts = useTexts().computers;
  const showNote = useNote();
  const change = async (value: 'off' | 'on') => {
    const result = await window.dalang.shareKeys({ isOn: value === 'on' });
    if (!result.ok) showNote(({ refusals }) => refusals[result.reason]);
  };
  return (
    <GlassPanel className={styles['panel']}>
      <div>
        <h2 className={styles['name']}>{texts.shareKeys}</h2>
        <p>{texts.shareKeysHelp}</p>
      </div>
      <Segmented
        label={texts.shareKeys}
        options={[
          { value: 'off', text: texts.shareOff },
          { value: 'on', text: texts.shareOn },
        ]}
        value={isOn ? 'on' : 'off'}
        onChange={(value) => void change(value)}
      />
      <p>{texts.shareKeysWarning}</p>
    </GlassPanel>
  );
}
