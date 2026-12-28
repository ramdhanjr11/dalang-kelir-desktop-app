import { useCallback, useState } from 'react';
import { periods, type Period, type ProjectUsage } from '../../../shared/usage';
import { useLoaded } from '../../app/use-loaded';
import { Button } from '../../components/Button';
import { formatUsd } from '../../components/format-usd';
import { LoadMessage } from '../../components/LoadMessage';
import { Segmented } from '../../components/Segmented';
import { Select } from '../../components/Select';
import { useTexts } from '../../i18n/language';
import { DayChart } from './DayChart';
import { addUp, joinDays, type DayAmounts } from './sum-usage';
import styles from './UsageScreen.module.css';
import { DayTable, ProjectTable } from './UsageTables';
import { UsageTiles } from './UsageTiles';

const ALL = 'all';

function Charts({ shown, days }: { shown: ProjectUsage[]; days: DayAmounts[] }) {
  const texts = useTexts().usage;
  // Limits belong to one project, so together they mean nothing.
  const only = shown.length === 1 ? shown[0] : undefined;
  const limit = only?.dailyLimitUsd;
  return (
    <div>
      <div className={styles['charts']}>
        <DayChart
          title={texts.costPerDay}
          values={days.map(({ day, costUsd }) => ({ day, value: costUsd }))}
          format={formatUsd}
          smallestStep={0.01}
          limit={limit ? { value: limit, text: texts.limit(formatUsd(limit)) } : undefined}
        />
        <DayChart
          title={texts.finishedPerDay}
          values={days.map(({ day, finished }) => ({ day, value: finished }))}
          format={String}
          smallestStep={1}
        />
      </div>
      {!limit && <p className={styles['help']}>{only ? texts.noLimit : texts.chooseForLimit}</p>}
    </div>
  );
}

export function UsageScreen() {
  const texts = useTexts().usage;
  const [period, setPeriod] = useState<Period>('14');
  const [projectId, setProjectId] = useState(ALL);
  const [isTable, setIsTable] = useState(false);
  const load = useCallback(() => window.dalang.getUsage({ period }), [period]);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;

  const usage = state.value;
  const shown = projectId === ALL ? usage : usage.filter((one) => one.projectId === projectId);
  const days = joinDays(shown);
  return (
    <div className={styles['screen']}>
      <div>
        <h1 className={styles['name']}>{texts.title}</h1>
        <p className={styles['help']}>{texts.help}</p>
      </div>
      <div className={styles['choices']}>
        <Segmented
          label={texts.period}
          options={periods.map((value) => ({ value, text: texts.days(value) }))}
          value={period}
          onChange={setPeriod}
        />
        <Select
          label={texts.project}
          isLabelHidden
          options={[
            { value: ALL, text: texts.allProjects },
            ...usage.map((one) => ({ value: one.projectId, text: one.name })),
          ]}
          value={projectId}
          onChange={setProjectId}
        />
        <Button
          className={styles['last']}
          onClick={() => {
            setIsTable(!isTable);
          }}
        >
          {isTable ? texts.asChart : texts.asTable}
        </Button>
      </div>
      <UsageTiles
        now={addUp(days)}
        before={addUp(shown.map((one) => one.before))}
        period={period}
      />
      {isTable ? <DayTable days={days} /> : <Charts shown={shown} days={days} />}
      <ProjectTable usage={usage} />
    </div>
  );
}
