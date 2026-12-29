import { useState } from 'react';
import { Dialog } from '../../components/Dialog';
import { Segmented } from '../../components/Segmented';
import { useTexts } from '../../i18n/language';
import { ExportForm } from './ExportForm';
import { ImportForm } from './ImportForm';

interface BackupDialogProps {
  /** Without projects there is nothing to export. */
  hasProjects: boolean;
  onClose: () => void;
}

export function BackupDialog({ hasProjects, onClose }: BackupDialogProps) {
  const texts = useTexts().backup;
  const [view, setView] = useState<'export' | 'import'>(hasProjects ? 'export' : 'import');
  return (
    <Dialog title={texts.open} onClose={onClose}>
      {hasProjects && (
        <Segmented
          label={texts.view}
          value={view}
          onChange={setView}
          options={(['export', 'import'] as const).map((value) => ({
            value,
            text: texts.views[value],
          }))}
        />
      )}
      {view === 'export' ? <ExportForm onDone={onClose} /> : <ImportForm onDone={onClose} />}
    </Dialog>
  );
}
