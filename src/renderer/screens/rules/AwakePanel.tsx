import { useState } from 'react';
import { readKeepsAwake, saveKeepsAwake } from '../../app/awake-choice';
import { GlassPanel } from '../../components/GlassPanel';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import styles from './RulesScreen.module.css';

/** Kept on this computer, unlike the rules above it. */
export function AwakePanel({ projectId }: { projectId: string }) {
  const texts = useTexts().awake;
  const [isOn, setIsOn] = useState(() => readKeepsAwake(projectId));
  return (
    <GlassPanel className={styles['panel']}>
      <h2>{texts.title}</h2>
      <div>
        <p aria-hidden="true">{texts.whileWorking}</p>
        <Segmented
          label={texts.whileWorking}
          value={isOn ? 'on' : 'off'}
          onChange={(value) => {
            setIsOn(value === 'on');
            saveKeepsAwake(projectId, value === 'on');
          }}
          options={[
            { value: 'on', text: texts.on },
            { value: 'off', text: texts.off },
          ]}
        />
      </div>
      <p className={styles['soft']}>{texts.help}</p>
    </GlassPanel>
  );
}
