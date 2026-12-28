import { useState } from 'react';
import type { ProjectSummary } from '../../../shared/project';
import { OTHER_WORK } from '../../../shared/report';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { Select } from '../../components/Select';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './ReportScreen.module.css';

interface OwnWorkFormProps {
  projects: ProjectSummary[];
  day: string;
}

export function OwnWorkForm({ projects, day }: OwnWorkFormProps) {
  const texts = useTexts().report;
  const showNote = useNote();
  const [text, setText] = useState('');
  const [projectId, setProjectId] = useState(OTHER_WORK);

  const add = async () => {
    const result = await window.dalang.addReportWork({ projectId, day, text });
    if (result.ok) setText('');
    else showNote(({ refusals }) => refusals[result.reason]);
  };
  return (
    <form
      className={styles['form']}
      onSubmit={(event) => {
        event.preventDefault();
        if (text.trim()) void add();
      }}
    >
      <TextField
        label={texts.ownWork}
        value={text}
        maxLength={300}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <Select
        label={texts.project}
        value={projectId}
        options={[
          { value: OTHER_WORK, text: texts.otherWork },
          ...projects.map(({ id, name }) => ({ value: id, text: name })),
        ]}
        onChange={setProjectId}
      />
      <Button type="submit">{texts.add}</Button>
    </form>
  );
}
