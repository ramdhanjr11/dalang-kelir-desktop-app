import { useState } from 'react';
import type { Elsewhere, Project } from '../../../shared/board';
import { Button } from '../../components/Button';
import { useTexts } from '../../i18n/language';
import { ReleaseDialog } from './ReleaseDialog';
import { TakeDialog } from './TakeDialog';

interface MoveButtonProps {
  project: Project;
  /** Missing if the agents run here. */
  elsewhere?: Elsewhere | undefined;
}

export function MoveButton({ project, elsewhere }: MoveButtonProps) {
  const texts = useTexts().move;
  const [isOpen, setIsOpen] = useState(false);
  const close = () => {
    setIsOpen(false);
  };
  return (
    <>
      <Button
        aria-label={(elsewhere ? texts.takeOf : texts.releaseOf)(project.name)}
        onClick={() => {
          setIsOpen(true);
        }}
      >
        {elsewhere ? texts.take : texts.release}
      </Button>
      {isOpen && !elsewhere && <ReleaseDialog project={project} onClose={close} />}
      {isOpen && elsewhere && (
        <TakeDialog project={project} elsewhere={elsewhere} onClose={close} />
      )}
    </>
  );
}
