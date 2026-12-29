import { useEffect, useState } from 'react';
import type { Result } from '../../../shared/api';
import { useNote } from '../../app/use-note';
import { useTexts } from '../../i18n/language';

/** For everything that ends with this computer being connected. */
export function useSignIn() {
  const { refusals } = useTexts();
  const showNote = useNote();
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  // Leaving the screen also ends the sign-in, so it cannot finish unseen.
  useEffect(() => {
    if (!isBusy) return;
    return () => {
      void window.dalang.cancelSignIn();
    };
  }, [isBusy]);

  const run = async (connect: () => Promise<Result<null>>) => {
    setError('');
    setIsBusy(true);
    const result = await connect();
    setIsBusy(false);
    if (result.ok) showNote((next) => next.computers.connected);
    else setError(refusals[result.reason]);
  };
  return { error, setError, isBusy, run };
}
