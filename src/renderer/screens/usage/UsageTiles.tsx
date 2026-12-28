import type { Amounts, Period } from '../../../shared/usage';
import { formatUsd } from '../../components/format-usd';
import { GlassPanel } from '../../components/GlassPanel';
import { useTexts } from '../../i18n/language';
import type { Texts } from '../../i18n/en';
import styles from './UsageTiles.module.css';

const readCostPerTask = ({ costUsd, finished }: Amounts) =>
  finished === 0 ? undefined : costUsd / finished;

function compare(
  now: number | undefined,
  before: number | undefined,
  { texts, period }: { texts: Texts['usage']; period: Period },
): string {
  if (!before) return texts.noBefore(period);
  if (now === undefined) return '';
  const percent = Math.round((now / before - 1) * 100);
  if (percent === 0) return texts.same(period);
  return percent > 0 ? texts.more(percent, period) : texts.less(-percent, period);
}

interface UsageTilesProps {
  now: Amounts;
  before: Amounts;
  period: Period;
}

export function UsageTiles({ now, before, period }: UsageTilesProps) {
  const texts = useTexts().usage;
  const perTask = readCostPerTask(now);
  const words = { texts, period };
  const tiles = [
    {
      name: texts.cost,
      value: formatUsd(now.costUsd),
      note: compare(now.costUsd, before.costUsd, words),
    },
    {
      name: texts.finished,
      value: String(now.finished),
      note: compare(now.finished, before.finished, words),
    },
    {
      name: texts.costPerTask,
      value: perTask === undefined ? texts.none : formatUsd(perTask),
      note: compare(perTask, readCostPerTask(before), words),
    },
  ];
  return (
    <div className={styles['tiles']}>
      {tiles.map(({ name, value, note }) => (
        <GlassPanel key={name} className={styles['tile']} aria-label={name}>
          <p className={styles['name']}>{name}</p>
          <p className={styles['value']}>{value}</p>
          <p className={styles['name']}>{note}</p>
        </GlassPanel>
      ))}
    </div>
  );
}
