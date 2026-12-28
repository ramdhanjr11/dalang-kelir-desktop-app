import type { Alone, Rules } from '../../../shared/rules';
import { GlassPanel } from '../../components/GlassPanel';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import styles from './RulesScreen.module.css';

const decisions = ['startTasks', 'approveIssues', 'retryFailed'] as const;

interface AlonePanelProps {
  alone: Alone;
  onChange: (part: Partial<Rules>) => void;
}

export function AlonePanel({ alone, onChange }: AlonePanelProps) {
  const texts = useTexts().rules;
  return (
    <GlassPanel className={styles['panel']}>
      <h2>{texts.alone}</h2>
      {decisions.map((decision) => (
        <div key={decision}>
          <p aria-hidden="true">{texts.decisions[decision]}</p>
          <Segmented
            label={texts.decisions[decision]}
            value={alone[decision] ? 'go' : 'ask'}
            onChange={(value) => {
              onChange({ alone: { ...alone, [decision]: value === 'go' } });
            }}
            options={[
              { value: 'ask', text: texts.ask },
              { value: 'go', text: texts.goAhead },
            ]}
          />
        </div>
      ))}
    </GlassPanel>
  );
}
