import { useCallback, useState } from 'react';
import type { RefusalReason } from '../../../shared/api';
import type { Elsewhere, Project } from '../../../shared/board';
import { useLoaded } from '../../app/use-loaded';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { ClaudeSignIn } from '../../components/ClaudeSignIn';
import { Dialog } from '../../components/Dialog';
import { FolderField } from '../../components/FolderField';
import form from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';

interface TakeDialogProps {
  project: Project;
  elsewhere: Elsewhere;
  onClose: () => void;
}

/** The second step of a move, or the only one if the other computer is lost. */
export function TakeDialog({ project, elsewhere, onClose }: TakeDialogProps) {
  const { move: texts, project: projectTexts, refusals, close } = useTexts();
  const showNote = useNote();
  const [folder, setFolder] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<RefusalReason | 'folderMissing'>();
  const { id: projectId, name } = project;
  const load = useCallback(() => window.dalang.checkTake({ projectId }), [projectId]);
  const { state } = useLoaded(load);
  const take = async () => {
    if (!folder) {
      setProblem('folderMissing');
      return;
    }
    setIsBusy(true);
    const result = await window.dalang.takeProject({ projectId, folder });
    setIsBusy(false);
    if (!result.ok) {
      setProblem(result.reason);
      return;
    }
    showNote((next) => next.move.taken(name));
    onClose();
  };
  const describe = () => {
    if (!problem) return undefined;
    return problem === 'folderMissing' ? projectTexts.folderMissing : refusals[problem];
  };
  const check = state.status === 'ready' ? state.value : undefined;
  return (
    <Dialog title={texts.takeTitle(name)} onClose={onClose}>
      <div className={form['form']}>
        {elsewhere.isReleased ? (
          <p>{texts.takeHelp}</p>
        ) : (
          <p role="alert">{texts.notReleased(elsewhere.computer)}</p>
        )}
        {check?.isSignedIn === false && (
          <>
            <p role="alert">{texts.noClaude}</p>
            <ClaudeSignIn />
          </>
        )}
        {check && check.missingKeys.length > 0 && (
          <p role="alert">{texts.noKeys(check.missingKeys)}</p>
        )}
        <FolderField
          folder={folder}
          error={describe()}
          onRefuse={setProblem}
          onChoose={(chosen) => {
            setFolder(chosen);
            setProblem(undefined);
          }}
        />
        <div className={form['actions']}>
          <CloseButton>{close}</CloseButton>
          <Button variant="primary" disabled={isBusy} onClick={() => void take()}>
            {isBusy ? texts.taking : texts.take}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
