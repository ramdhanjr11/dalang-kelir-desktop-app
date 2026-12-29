import type { ProjectUsage } from '../../../shared/usage';
import { formatUsd } from '../../components/format-usd';
import { GlassPanel } from '../../components/GlassPanel';
import { useLanguage, useTexts } from '../../i18n/language';
import { formatDay } from './format-day';
import { addUp, type DayAmounts } from './sum-usage';
import styles from './UsageTables.module.css';

/** The same numbers as in the charts, newest first. */
export function DayTable({ days }: { days: DayAmounts[] }) {
  const texts = useTexts().usage;
  const { language } = useLanguage();
  return (
    <GlassPanel className={styles['panel']}>
      <table className={styles['table']}>
        <thead>
          <tr>
            <th scope="col">{texts.day}</th>
            <th scope="col">{texts.cost}</th>
            <th scope="col">{texts.finished}</th>
          </tr>
        </thead>
        <tbody>
          {days.toReversed().map(({ day, costUsd, finished }, index) => (
            <tr key={day}>
              <th scope="row">{index === 0 ? texts.today : formatDay(day, language)}</th>
              <td>{formatUsd(costUsd)}</td>
              <td>{finished}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </GlassPanel>
  );
}

/** Compares the projects, the most expensive first. */
export function ProjectTable({ usage }: { usage: ProjectUsage[] }) {
  const texts = useTexts().usage;
  const rows = usage
    .map(({ projectId, name, days }) => ({ projectId, name, ...addUp(days) }))
    .sort((one, two) => two.costUsd - one.costUsd);
  const highest = rows[0]?.costUsd ?? 0;
  return (
    <GlassPanel className={styles['panel']}>
      <h2 className={styles['title']}>{texts.byProject}</h2>
      <table className={styles['table']}>
        <thead>
          <tr>
            <th scope="col">{texts.project}</th>
            <th scope="col">{texts.cost}</th>
            <th scope="col">{texts.finished}</th>
            <th scope="col">{texts.costPerTask}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ projectId, name, costUsd, finished }) => (
            <tr key={projectId}>
              <th scope="row">{name}</th>
              <td>
                <span className={styles['cost']}>
                  <span className={styles['track']}>
                    <span
                      className={styles['bar']}
                      style={{ width: `${String(highest && (costUsd / highest) * 100)}%` }}
                    />
                  </span>
                  {formatUsd(costUsd)}
                </span>
              </td>
              <td>{finished}</td>
              <td>{finished === 0 ? texts.none : formatUsd(costUsd / finished)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </GlassPanel>
  );
}
