import { useCallback, useState } from 'react';
import { dayOf } from '../../../shared/day';
import type { ProjectSummary } from '../../../shared/project';
import { useLoaded } from '../../app/use-loaded';
import { useReport } from '../../app/use-note';
import { Button } from '../../components/Button';
import { GlassPanel } from '../../components/GlassPanel';
import { LoadMessage } from '../../components/LoadMessage';
import { useLanguage, useTexts } from '../../i18n/language';
import { DayHeading } from './DayHeading';
import { OwnWorkForm } from './OwnWorkForm';
import { ReportGroups } from './ReportGroups';
import styles from './ReportScreen.module.css';
import { useDrafts } from './use-drafts';
import { WriteReport } from './WriteReport';
import { writeReport } from './write-report';

export function ReportScreen({ projects }: { projects: ProjectSummary[] }) {
  const allTexts = useTexts();
  const texts = allTexts.report;
  const { language } = useLanguage();
  const tell = useReport();
  const [day, setDay] = useState(() => dayOf(new Date()));
  const load = useCallback(() => window.dalang.getReport({ day, language }), [day, language]);
  const { drafts, setDraft, dropDrafts } = useDrafts(`${day} ${language}`);
  const { state, refresh } = useLoaded(load);
  if (state.status !== 'ready') return <LoadMessage status={state.status} onRetry={refresh} />;
  const report = state.value;

  const copy = async () => {
    const text = writeReport(report, { all: allTexts, language, drafts });
    const result = await window.dalang.copyText({ text });
    tell(result, (all) => all.report.copied);
  };
  return (
    <div className={styles['screen']}>
      <div className={styles['heading']}>
        <div>
          <h1 className={styles['title']}>{texts.title}</h1>
          <p className={styles['help']}>{texts.help}</p>
        </div>
        <Button variant="primary" onClick={() => void copy()}>
          {texts.copy}
        </Button>
      </div>
      <GlassPanel className={styles['panel']}>
        <DayHeading report={report} onOpen={setDay} />
        <WriteReport
          key={`${report.day} ${language}`}
          report={report}
          drafts={drafts}
          onWrite={dropDrafts}
        />
        <ReportGroups
          key={`text ${report.day}`}
          report={report}
          drafts={drafts}
          onDraft={setDraft}
        />
        {report.leftOut > 0 && (
          <Button
            className={styles['restore']}
            onClick={() => void window.dalang.restoreReport({ day: report.day })}
          >
            {texts.restore(report.leftOut)}
          </Button>
        )}
        <OwnWorkForm projects={projects} day={report.day} />
      </GlassPanel>
    </div>
  );
}
