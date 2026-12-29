import { useState } from 'react';
import { useNote } from '../../app/use-note';
import { Button } from '../../components/Button';
import { ConfirmDelete } from '../../components/ConfirmDelete';
import { useTexts } from '../../i18n/language';

export function LeaveButton() {
  const texts = useTexts().computers;
  const showNote = useNote();
  const [isAsking, setIsAsking] = useState(false);
  const leave = async () => {
    const result = await window.dalang.leaveSync();
    if (result.ok) showNote((next) => next.computers.left);
    return result;
  };
  return (
    <>
      <Button
        variant="danger"
        onClick={() => {
          setIsAsking(true);
        }}
      >
        {texts.leave}
      </Button>
      {isAsking && (
        <ConfirmDelete
          title={texts.leaveTitle}
          confirmText={texts.leave}
          onConfirm={leave}
          onClose={() => {
            setIsAsking(false);
          }}
        >
          <p>{texts.leaveHelp}</p>
        </ConfirmDelete>
      )}
    </>
  );
}
