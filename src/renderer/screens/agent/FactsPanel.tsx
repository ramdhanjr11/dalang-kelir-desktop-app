import { modelNames } from '../../../shared/rules';
import { formatUsd } from '../../components/format-usd';
import type { Work } from '../../../shared/work';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import styles from './FactsPanel.module.css';

export function FactsPanel({ work: { branch, model, costUsd } }: { work: Work }) {
  const texts = useTexts().work;
  return (
    <GlassPanel className={styles['panel']}>
      <h2 className={styles['title']}>{texts.details}</h2>
      <dl className={styles['facts']}>
        <dt>{texts.branch}</dt>
        <dd>
          <code>{branch}</code>
        </dd>
        <dt>{texts.model}</dt>
        <dd>{model ? (modelNames[model] ?? model) : texts.unknown}</dd>
        <dt>{texts.cost}</dt>
        <dd>{costUsd === undefined ? texts.unknown : formatUsd(costUsd)}</dd>
      </dl>
    </GlassPanel>
  );
}
