import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './ServerForm.module.css';

export interface TypedServer {
  host: string;
  port: string;
  user: string;
}

interface ServerFieldsProps {
  server: TypedServer;
  onChange: (server: TypedServer) => void;
}

export function ServerFields({ server, onChange }: ServerFieldsProps) {
  const texts = useTexts().vault;
  const field = (key: keyof TypedServer, label: string) => (
    <TextField
      label={label}
      value={server[key]}
      spellCheck={false}
      onChange={(event) => {
        onChange({ ...server, [key]: event.target.value });
      }}
    />
  );
  return (
    <>
      <div className={styles['place']}>
        {field('host', texts.host)}
        {field('port', texts.port)}
      </div>
      {field('user', texts.user)}
    </>
  );
}
