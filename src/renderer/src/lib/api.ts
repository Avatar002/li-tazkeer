import { useCallback, useEffect, useState } from 'react';
import type { EventMap, InvokeArgs, InvokeChannel, InvokeResult } from '@shared/ipc';

export function call<K extends InvokeChannel>(channel: K, ...args: InvokeArgs<K>): Promise<InvokeResult<K>> {
  return window.api.invoke(channel, ...args);
}

export interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: boolean;
  reload: () => void;
  setData: (d: T) => void;
}

/** Runs `fn` on mount and whenever `deps` change; ignores results that arrive after unmount/changes. */
export function useAsync<T>(fn: () => Promise<T>, deps: readonly unknown[]): AsyncState<T> {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: boolean }>({ data: null, loading: true, error: false });
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: false }));
    fn()
      .then((data) => live && setState({ data, loading: false, error: false }))
      .catch(() => live && setState((s) => ({ ...s, loading: false, error: true })));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);
  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((data: T) => setState((s) => ({ ...s, data })), []);
  return { ...state, reload, setData };
}

export function useEvent<K extends keyof EventMap>(channel: K, listener: (...args: EventMap[K]) => void): void {
  useEffect(() => window.api.on(channel, listener));
}
