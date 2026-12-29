import { useState } from 'react';
import { levelsFor, serviceActions, type Account } from '../../../shared/account';
import type { RefusalReason, Result } from '../../../shared/api';
import { serverFolderSchema } from '../../../shared/server';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Segmented } from '../../components/Segmented';
import { TextField } from '../../components/TextField';
import { useTexts } from '../../i18n/language';
import styles from './AccountsPanel.module.css';

export function AccessCard({ account, projectId }: { account: Account; projectId: string }) {
  const { vault: texts, refusals } = useTexts();
  const [refusal, setRefusal] = useState<RefusalReason>();
  const { id: accountId, name, service } = account;
  const ref = { accountId, projectId };
  const access = account.access.find((one) => one.projectId === projectId);
  const [isWrong, setIsWrong] = useState(false);
  const [folder, setFolder] = useState('');
  const place = { other: texts.onlyAt, ssh: texts.onlyIn, github: texts.only, gitlab: texts.only };
  const change = async (request: Promise<Result<null>>) => {
    const result = await request;
    setRefusal(result.ok ? undefined : result.reason);
  };
  const allow = () => {
    const typed = service === 'ssh' ? serverFolderSchema.safeParse(folder) : undefined;
    setIsWrong(typed?.success === false);
    if (typed?.success === false) return;
    void change(window.dalang.allowAccount(typed ? { ...ref, folder: typed.data } : ref));
  };
  return (
    <Card className={styles['card']}>
      <div className={styles['heading']}>
        <div>
          <h3 className={styles['name']}>{name}</h3>
          <p className={styles['soft']}>
            {access ? place[service](access.repository) : texts.blocked}
          </p>
        </div>
        <Button
          variant={access ? 'danger' : 'go'}
          aria-label={access ? texts.removeOf(name) : texts.allowOf(name)}
          onClick={() => {
            if (access) void change(window.dalang.removeAccess(ref));
            else allow();
          }}
        >
          {access ? texts.remove : texts.allow}
        </Button>
      </div>
      {service === 'ssh' && !access && (
        <TextField
          label={texts.serverFolder}
          value={folder}
          spellCheck={false}
          error={isWrong ? texts.serverFolderWrong : undefined}
          onChange={(event) => {
            setFolder(event.target.value);
            setIsWrong(false);
          }}
        />
      )}
      {access &&
        serviceActions[service].map((action) => (
          <div key={action} className={styles['level']}>
            <span>{texts.actions[action]}</span>
            <Segmented
              label={`${texts.actions[action]}, ${name}`}
              value={access.levels[action]}
              options={levelsFor(action).map((level) => ({
                value: level,
                text: texts.levels[level],
              }))}
              onChange={(level) => void change(window.dalang.setAccess({ ...ref, action, level }))}
            />
          </div>
        ))}
      {refusal && <p role="alert">{refusals[refusal]}</p>}
    </Card>
  );
}
