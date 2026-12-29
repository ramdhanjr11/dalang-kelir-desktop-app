import type { Report } from '../../../shared/report';
import { reportWith, useNote } from '../../app/use-note';
import { useLanguage, useTexts } from '../../i18n/language';
import styles from './ReportGroups.module.css';
import { ReportLines } from './ReportLines';
import { ReportText } from './ReportText';
import { listRest, readText } from './write-report';

interface ReportGroupsProps {
  report: Report;
  drafts: Record<string, string>;
  onDraft: (projectId: string, draft: string) => void;
}

/** Each project with its complete text, or with the simple list as long as there is none. */
export function ReportGroups({ report: { day, groups }, drafts, onDraft }: ReportGroupsProps) {
  const texts = useTexts().report;
  const showNote = useNote();
  const { language } = useLanguage();
  const save = async (projectId: string, text: string) => {
    const result = await window.dalang.editReport({ projectId, day, language, text });
    reportWith(showNote)(result);
    return result.ok;
  };
  const remove = async (projectId: string, text: string) => {
    if (!(await save(projectId, ''))) return;
    showNote(({ report }) => report.textRemoved, { onUndo: () => void save(projectId, text) });
  };
  if (groups.length === 0) return <p className={styles['empty']}>{texts.empty}</p>;
  return (
    <div className={styles['groups']}>
      {groups.map((group) => {
        const { projectId, name = texts.otherWork } = group;
        const text = readText(group, texts);
        const rest = listRest(group);
        return (
          <section key={projectId} aria-label={name}>
            <h3 className={styles['name']}>{name}</h3>
            {text !== undefined && (
              <ReportText
                name={name}
                text={text}
                draft={drafts[projectId]}
                onDraft={(draft) => {
                  onDraft(projectId, draft);
                }}
                onSave={(changed) => void save(projectId, changed)}
                onRemove={() => void remove(projectId, drafts[projectId] ?? text)}
              />
            )}
            {text !== undefined && rest.length > 0 && (
              <p className={styles['explanation']}>{texts.later}</p>
            )}
            <ReportLines projectId={projectId} day={day} lines={rest} />
          </section>
        );
      })}
    </div>
  );
}
