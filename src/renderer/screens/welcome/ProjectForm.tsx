import { useState, type SyntheticEvent } from 'react';
import type { RefusalReason } from '../../../shared/api';
import { Button } from '../../components/Button';
import { FolderField } from '../../components/FolderField';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './ProjectForm.module.css';

type Problem = 'nameMissing' | 'folderMissing' | RefusalReason;

interface ProjectFormProps {
  onCreated: (projectId: string) => void;
}

export function ProjectForm({ onCreated }: ProjectFormProps) {
  const texts = useTexts();
  const [name, setName] = useState('');
  const [folder, setFolder] = useState('');
  const [problem, setProblem] = useState<Problem>();

  const create = async (event: SyntheticEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setProblem('nameMissing');
      return;
    }
    if (!folder) {
      setProblem('folderMissing');
      return;
    }
    const result = await window.dalang.addProject({ name, folder });
    if (result.ok) onCreated(result.value.id);
    else setProblem(result.reason);
  };

  const describe = (reason: Problem) =>
    reason === 'nameMissing' || reason === 'folderMissing'
      ? texts.project[reason]
      : texts.refusals[reason];
  const isNameProblem = problem === 'nameMissing' || problem === 'name_taken';

  return (
    <form className={styles['form']} onSubmit={(event) => void create(event)}>
      <TextField
        label={texts.project.name}
        value={name}
        maxLength={60}
        error={problem && isNameProblem ? describe(problem) : undefined}
        onChange={(event) => {
          setName(event.target.value);
          setProblem(undefined);
        }}
      />
      <FolderField
        folder={folder}
        error={problem && !isNameProblem ? describe(problem) : undefined}
        onRefuse={setProblem}
        onChoose={(chosen) => {
          setFolder(chosen);
          setProblem(undefined);
        }}
      />
      <Button type="submit" variant="primary">
        {texts.project.create}
      </Button>
    </form>
  );
}
