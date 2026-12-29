import { useState } from 'react';
import type { Computer } from '../../../shared/sync';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { GlassPanel } from '../../components/GlassPanel';
import { useLanguage, useTexts } from '../../i18n/language';
import { formatTime } from '../agent/format-time';
import styles from './ComputersScreen.module.css';

interface ComputerListProps {
  computers: Computer[];
  syncedAt: string | undefined;
  onSync: () => void;
}

export function ComputerList({ computers, syncedAt, onSync }: ComputerListProps) {
  const { language } = useLanguage();
  const texts = useTexts().computers;
  const showNote = useNote();
  const [leaving, setLeaving] = useState<Computer>();
  const remove = async ({ id: computerId, name }: Computer) => {
    const result = await window.dalang.removeComputer({ computerId });
    if (result.ok) showNote((next) => next.computers.removed(name));
    return result;
  };
  return (
    <GlassPanel className={styles['panel']}>
      <h2 className={styles['name']}>{texts.yours}</h2>
      <ul className={styles['list']}>
        {computers.map((computer) => (
          <li key={computer.id}>
            <Card className={styles['computer']}>
              <div>
                <h3>{computer.name}</h3>
                {computer.isThis && <p>{texts.thisOne}</p>}
              </div>
              {!computer.isThis && (
                <Button
                  variant="danger"
                  aria-label={texts.removeOf(computer.name)}
                  onClick={() => {
                    setLeaving(computer);
                  }}
                >
                  {texts.remove}
                </Button>
              )}
            </Card>
          </li>
        ))}
      </ul>
      {syncedAt && <p>{texts.synced(formatTime(syncedAt, language))}</p>}
      <Button onClick={onSync}>{texts.syncNow}</Button>
      {leaving && (
        <ConfirmDelete
          title={texts.removeTitle(leaving.name)}
          confirmText={texts.remove}
          onConfirm={() => remove(leaving)}
          onClose={() => {
            setLeaving(undefined);
          }}
        >
          <p>{texts.removeHelp}</p>
          <p>{texts.removeStolen}</p>
        </ConfirmDelete>
      )}
    </GlassPanel>
  );
}
