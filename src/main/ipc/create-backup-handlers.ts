import { dayOf } from '../../shared/day';
import type { Handlers } from './answer-request';
import type { Dependencies } from './dependencies';

export function createBackupHandlers({
  backups,
  backupFiles,
}: Dependencies): Pick<Handlers, 'exportBackup' | 'chooseBackup' | 'openBackup' | 'importBackup'> {
  return {
    exportBackup: async ({ password, hasKeys }) => {
      const content = await backups.write(password, hasKeys);
      return backupFiles.save(`dalang-backup-${dayOf(new Date())}.dalang`, content);
    },
    chooseBackup: async () => {
      const file = await backupFiles.open();
      if (file) backups.choose(file.content);
      return file?.name ?? null;
    },
    openBackup: ({ password }) => backups.open(password),
    importBackup: (choice) => backups.import(choice).then(() => null),
  };
}
