import { useState } from 'react';
import type { RefusalReason } from '../../../shared/api';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import styles from './GetIssues.module.css';

/** Brings the open issues of the repository to the Board. */
export function GetIssues({ projectId }: { projectId: string }) {
  const { board: texts, refusals } = useTexts();
  const showNote = useNote();
  const [isBusy, setIsBusy] = useState(false);
  const [refusal, setRefusal] = useState<RefusalReason>();
  const load = async () => {
    setIsBusy(true);
    setRefusal(undefined);
    const result = await window.dalang.importIssues({ projectId });
    setIsBusy(false);
    if (result.ok) showNote((next) => next.board.gotIssues(result.value.added));
    else setRefusal(result.reason);
  };
  return (
    <div className={styles['get']}>
      <Button disabled={isBusy} onClick={() => void load()}>
        {isBusy ? texts.gettingIssues : texts.getIssues}
      </Button>
      {refusal && <p role="alert">{refusals[refusal]}</p>}
    </div>
  );
}
