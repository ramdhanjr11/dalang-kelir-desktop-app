import { useState } from 'react';
import type { AgentFailure } from '../../../shared/agent';
import { OTHER_WORK, type Report } from '../../../shared/report';
import { reportWith, useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { useLanguage, useTexts } from '../../i18n/language';
import styles from './ReportScreen.module.css';
import { readText } from './write-report';

interface WriteReportProps {
  report: Report;
  drafts: Record<string, string>;
  onWrite: () => void;
}

/** Lets Dalang write the complete report, one project after the other. */
export function WriteReport({ report: { day, groups }, drafts, onWrite }: WriteReportProps) {
  const allTexts = useTexts();
  const texts = allTexts.report;
  const { language } = useLanguage();
  const showNote = useNote();
  const [isWriting, setIsWriting] = useState(false);
  const [failure, setFailure] = useState<AgentFailure>();
  const written = groups.filter(({ projectId }) => projectId !== OTHER_WORK);
  if (written.length === 0) return null;

  /** Returns whether to go on. What stops one project would stop the next one too. */
  const writeOne = async (projectId: string) => {
    const result = await window.dalang.writeReport({ projectId, day, language });
    if (!result.ok) {
      reportWith(showNote)(result);
      return false;
    }
    setFailure(result.value.failure);
    return !result.value.failure;
  };
  const write = async () => {
    // The user may have changed the earlier texts, so they can come back.
    const before = written.flatMap((group) => {
      const text = drafts[group.projectId] ?? readText(group, texts);
      return group.written && text ? [{ projectId: group.projectId, text }] : [];
    });
    onWrite();
    setIsWriting(true);
    setFailure(undefined);
    let isFine = true;
    for (const { projectId } of written) isFine = isFine && (await writeOne(projectId));
    setIsWriting(false);
    if (isFine) {
      showNote(({ report }) => report.written, {
        ...(before.length > 0 && {
          onUndo: () => {
            before.forEach((text) => void window.dalang.editReport({ day, language, ...text }));
          },
        }),
      });
    }
  };
  const isAgain = written.some((group) => group.written);
  return (
    <div className={styles['write']}>
      <Button disabled={isWriting} onClick={() => void write()}>
        {isWriting ? texts.writing : isAgain ? texts.writeAgain : texts.write}
      </Button>
      <p className={styles['soft']} role={failure ? 'alert' : undefined}>
        {failure ? allTexts.board.failures[failure] : texts.writeHelp}
      </p>
      {failure === 'signed_out' && <ClaudeSignIn />}
    </div>
  );
}
