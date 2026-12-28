import { useState, type SyntheticEvent } from 'react';
import type { RefusalReason } from '../../../shared/api';
import { Button } from '../../components/Button';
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

  const pickFolder = async () => {
    const result = await window.dalang.chooseFolder();
    if (!result.ok) setProblem(result.reason);
    if (!result.ok || !result.value) return;
    setFolder(result.value);
    setProblem(undefined);
  };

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
      <div className={styles['folder']}>
        <TextField
          label={texts.project.folder}
          value={folder}
          placeholder={texts.project.noFolder}
          readOnly
          error={problem && !isNameProblem ? describe(problem) : undefined}
        />
        <Button onClick={() => void pickFolder()}>{texts.project.chooseFolder}</Button>
      </div>
      <Button type="submit" variant="primary">
        {texts.project.create}
      </Button>
    </form>
  );
}
