import { MOST_AGENTS_AT_ONCE, type Rules } from '../../../shared/rules';
import { formatUsd } from '../../components/format-usd';
import { GlassPanel } from '../../components/GlassPanel';
import { Select } from '../../components/Select';
import { useTexts } from '../../i18n/language';
import styles from './RulesScreen.module.css';
import { UsdSelect } from './UsdSelect';

const counts = Array.from({ length: MOST_AGENTS_AT_ONCE }, (_, index) => String(index + 1));

interface LimitsPanelProps {
  rules: Rules;
  spentTodayUsd: number;
  onChange: (part: Partial<Rules>) => void;
}

export function LimitsPanel({ rules, spentTodayUsd, onChange }: LimitsPanelProps) {
  const texts = useTexts().rules;
  return (
    <GlassPanel className={styles['panel']}>
      <h2>{texts.limits}</h2>
      <Select
        label={texts.atOnce}
        value={String(rules.agentLimit)}
        options={counts.map((count) => ({ value: count, text: count }))}
        onChange={(count) => {
          onChange({ agentLimit: Number(count) });
        }}
      />
      <UsdSelect
        label={texts.daily}
        value={rules.dailyLimitUsd}
        onChange={(dailyLimitUsd) => {
          onChange({ dailyLimitUsd });
        }}
      />
      <p>{texts.spentToday(formatUsd(spentTodayUsd))}</p>
      <p className={styles['soft']}>{texts.limitHelp}</p>
    </GlassPanel>
  );
}
