import { useState } from 'react';
import type { RefusalReason } from '../../../shared/api';
import type { Board } from '../../../shared/board';
import { actionKindSchema, allowedLevels } from '../../../shared/permission';
import { CloseButton } from '../../components/CloseButton';
import { Dialog } from '../../components/Dialog';
import { Select } from '../../components/Select';
import { useTexts } from '../../i18n/language';
import styles from '../../components/Form.module.css';

export function PermissionsDialog({ board, onClose }: { board: Board; onClose: () => void }) {
  const texts = useTexts();
  const [refusal, setRefusal] = useState<RefusalReason>();
  const { kinds, levels } = texts.permissions;
  return (
    <Dialog title={texts.permissions.title} onClose={onClose}>
      <div className={styles['form']}>
        <p>{texts.permissions.help}</p>
        {actionKindSchema.options.map((action) => (
          <Select
            key={action}
            label={kinds[action]}
            value={board.permissions[action]}
            options={allowedLevels[action].map((level) => ({ value: level, text: levels[level] }))}
            onChange={(level) => {
              const input = { projectId: board.project.id, action, level };
              void window.dalang.setPermission(input).then((result) => {
                setRefusal(result.ok ? undefined : result.reason);
              });
            }}
          />
        ))}
        <p>{texts.permissions.neverAutomatic}</p>
        <p aria-live="polite">{refusal && texts.refusals[refusal]}</p>
        <div className={styles['actions']}>
          <CloseButton>{texts.close}</CloseButton>
        </div>
      </div>
    </Dialog>
  );
}
