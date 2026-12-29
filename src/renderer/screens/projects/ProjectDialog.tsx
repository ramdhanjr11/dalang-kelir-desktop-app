import { useState, type SyntheticEvent } from 'react';
import type { RefusalReason } from '../../../shared/api';
import type { Board } from '../../../shared/board';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import { FolderField } from '../../components/FolderField';
import styles from '../../components/Form.module.css';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';

type Problem = 'nameMissing' | RefusalReason;

interface ProjectDialogProps {
  board: Pick<Board, 'project' | 'elsewhere'>;
  onClose: () => void;
}

/** Renames a project, points to its new folder or puts it away. */
export function ProjectDialog({ board, onClose }: ProjectDialogProps) {
  const { id: projectId, ...project } = board.project;
  const texts = useTexts();
  const showNote = useNote();
  const [name, setName] = useState(project.name);
  const [folder, setFolder] = useState(project.folder);
  const [problem, setProblem] = useState<Problem>();
  const isNameProblem = problem === 'nameMissing' || problem === 'name_taken';
  const describe = () => {
    if (!problem) return undefined;
    return problem === 'nameMissing' ? texts.project.nameMissing : texts.refusals[problem];
  };

  const save = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setProblem('nameMissing');
      return;
    }
    const result = await window.dalang.changeProject({ projectId, name, folder });
    if (!result.ok) {
      setProblem(result.reason);
      return;
    }
    showNote(({ project: { changed } }) => changed(name.trim()));
    onClose();
  };
  const bringBack = () => void window.dalang.bringBackProject({ projectId });
  const archive = async () => {
    const result = await window.dalang.archiveProject({ projectId });
    if (!result.ok) {
      setProblem(result.reason);
      return;
    }
    showNote(({ project: { putAway } }) => putAway(project.name), { onUndo: bringBack });
    onClose();
  };
  const changeName = (value: string) => {
    setName(value);
    setProblem(undefined);
  };
  const changeFolder = (value: string) => {
    setFolder(value);
    setProblem(undefined);
  };

  return (
    <Dialog title={texts.project.change} onClose={onClose}>
      <form className={styles['form']} onSubmit={(event) => void save(event)}>
        <TextField
          label={texts.project.name}
          value={name}
          maxLength={60}
          error={isNameProblem ? describe() : undefined}
          onChange={(event) => {
            changeName(event.target.value);
          }}
        />
        {!board.elsewhere && (
          <FolderField
            folder={folder}
            error={isNameProblem ? undefined : describe()}
            onRefuse={setProblem}
            onChoose={changeFolder}
          />
        )}
        <p>{board.elsewhere ? texts.refusals.other_computer : texts.project.archiveHelp}</p>
        <div className={styles['actions']}>
          {!board.elsewhere && (
            <Button variant="danger" className={styles['apart']} onClick={() => void archive()}>
              {texts.project.archive}
            </Button>
          )}
          <CloseButton>{texts.cancel}</CloseButton>
          <Button type="submit" variant="primary">
            {texts.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
