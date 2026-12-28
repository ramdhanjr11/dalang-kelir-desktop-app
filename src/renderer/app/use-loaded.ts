import { useCallback, useEffect, useState } from 'react';
import type { Result } from '../../shared/api';

export type Loaded<Value> =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: Value };

/**
 * Loads a value and loads it again after every saved change. What is already on screen stays
 * there until the new value arrives. `load` must keep its identity between renders.
 */
export function useLoaded<Value>(load: () => Promise<Result<Value>>) {
  const [state, setState] = useState<Loaded<Value>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    let isLoading = false;
    let isOutdated = false;

    // One request at a time: many quick changes lead to one more request, not to many.
    const refresh = async () => {
      if (isLoading) {
        isOutdated = true;
        return;
      }
      isLoading = true;
      const result = await load();
      isLoading = false;
      if (!isCurrent) return;
      setState(result.ok ? { status: 'ready', value: result.value } : { status: 'error' });
      if (!isOutdated) return;
      isOutdated = false;
      await refresh();
    };

    void refresh();
    const stopListening = window.dalang.onChange(() => void refresh());
    return () => {
      isCurrent = false;
      stopListening();
    };
  }, [load, attempt]);

  const refresh = useCallback(() => {
    setAttempt((count) => count + 1);
  }, []);
  return { state, refresh };
}
