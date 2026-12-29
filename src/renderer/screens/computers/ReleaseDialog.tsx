import { useCallback, useState } from 'react';
import type { Project } from '../../../shared/board';
import type { RefusalReason } from '../../../shared/api';
import { useLoaded } from '../../app/use-loaded';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import form from '../../components/Form.module.css';
import { useTexts } from '../../i18n/language';

interface ReleaseDialogProps {
  project: Project;
  onClose: () => void;
}

/** The first step of a move, on the computer where the agents run now. */
export function ReleaseDialog({ project, onClose }: ReleaseDialogProps) {
  const { move: texts, refusals, close } = useTexts();
  const showNote = useNote();
  const [isBusy, setIsBusy] = useState(false);
  const [refusal, setRefusal] = useState<RefusalReason>();
  const { id: projectId, name } = project;
  const load = useCallback(() => window.dalang.checkRelease({ projectId }), [projectId]);
  const { state } = useLoaded(load);
  const release = async () => {
    setIsBusy(true);
    const result = await window.dalang.releaseProject({ projectId });
    setIsBusy(false);
    if (!result.ok) {
      setRefusal(result.reason);
      return;
    }
    showNote((next) => next.move.released(name));
    onClose();
  };
  return (
    <Dialog title={texts.releaseTitle(name)} onClose={onClose}>
      <div className={form['form']}>
        <p>{texts.releaseHelp}</p>
        {state.status === 'ready' && <p>{texts.unsent(state.value.unsent)}</p>}
        {state.status === 'ready' && state.value.hasOwnWork && (
          <p role="alert">{texts.ownWork(project.folder)}</p>
        )}
        {refusal && <p role="alert">{refusals[refusal]}</p>}
        <div className={form['actions']}>
          <CloseButton>{close}</CloseButton>
          <Button variant="primary" disabled={isBusy} onClick={() => void release()}>
            {isBusy ? texts.releasing : texts.release}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
