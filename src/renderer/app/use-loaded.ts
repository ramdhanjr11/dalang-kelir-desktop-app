import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from '../../shared/api';

export type Loaded<Value> =
  { status: 'loading' } | { status: 'error' } | { status: 'ready'; value: Value };

/**
 * Loads a value and loads it again after every saved change. What is already on screen stays
 * there until the new value arrives. `load` must keep its identity between renders.
 */
export function useLoaded<Value>(load: () => Promise<Result<Value>>) {
  const [state, setState] = useState<Loaded<Value>>({ status: 'loading' });
  const latest = useRef(0);

  const refresh = useCallback(async () => {
    latest.current += 1;
    const request = latest.current;
    const result = await load();
    // An older answer may arrive after a newer one.
    if (request !== latest.current) return;
    setState(result.ok ? { status: 'ready', value: result.value } : { status: 'error' });
  }, [load]);

  useEffect(() => {
    void refresh();
    return window.dalang.onChange(() => void refresh());
  }, [refresh]);

  return { state, refresh };
}
