import type { MessageFile } from '../../../shared/message-file';
import { joinClasses } from '../../components/join-classes';
import { useTexts } from '../../i18n/language';
import { AttachedFile } from './AttachedFile';
import styles from './AttachedFile.module.css';

interface UnsentFilesProps {
  files: MessageFile[];
  onChange: (files: MessageFile[]) => void;
}

export function UnsentFiles({ files, onChange }: UnsentFilesProps) {
  const { files: texts } = useTexts().chat;
  if (files.length === 0) return null;
  return (
    <ul aria-label={texts.list} className={joinClasses(styles['files'], styles['unsent'])}>
      {files.map((file, index) => (
        <AttachedFile
          key={index}
          name={file.name}
          remove={{
            label: texts.remove(file.name),
            run: () => {
              onChange(files.filter((other) => other !== file));
            },
          }}
        />
      ))}
    </ul>
  );
}
