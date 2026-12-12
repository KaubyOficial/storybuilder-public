import { useCallback, useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

type Options = {
  debounceMs?: number;
};

/**
 * Debounced autosave with a manual flush (use on blur).
 *
 * Invariants:
 * - `pendingRef` holds the most-recent unsaved value.
 * - While a save is in flight, new `schedule()` calls overwrite `pendingRef`
 *   and re-arm the timer; we only clear `pendingRef` after a successful save
 *   if it still equals the value we just persisted (so we don't drop a value
 *   the user typed during the await).
 * - All `setStatus` calls are guarded by `isMountedRef` to avoid React
 *   warnings when the component unmounts mid-save.
 */
export function useAutosave<T>(
  persist: (value: T) => Promise<void>,
  { debounceMs = 500 }: Options = {},
) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const timerRef = useRef<number | null>(null);
  const pendingRef = useRef<{ value: T } | null>(null);
  const inFlightRef = useRef(false);
  const persistRef = useRef(persist);
  const isMountedRef = useRef(true);

  useEffect(() => {
    persistRef.current = persist;
  }, [persist]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      // Fire-and-forget flush of any pending value before unmount. Critical for
      // route changes within the debounce window (e.g. chapter swap right after
      // typing) — without this the last keystrokes are dropped.
      if (pendingRef.current && !inFlightRef.current) {
        const value = pendingRef.current.value;
        pendingRef.current = null;
        void persistRef.current(value);
      }
    };
  }, []);

  const safeSetStatus = useCallback((next: SaveStatus) => {
    if (isMountedRef.current) setStatus(next);
  }, []);

  const doPersist = useCallback(
    async (value: T) => {
      inFlightRef.current = true;
      safeSetStatus('saving');
      try {
        await persistRef.current(value);
        // Only clear pending if no newer value arrived during the save.
        if (pendingRef.current && pendingRef.current.value === value) {
          pendingRef.current = null;
        }
        safeSetStatus('saved');
      } catch {
        safeSetStatus('error');
      } finally {
        inFlightRef.current = false;
        // A newer value arrived during the save — flush it immediately.
        if (pendingRef.current) {
          const next = pendingRef.current.value;
          void doPersist(next);
        }
      }
    },
    [safeSetStatus],
  );

  const schedule = useCallback(
    (value: T) => {
      // Deferred work — async callbacks (TipTap commands after `await`, etc.)
      // can fire schedule() after the host component already unmounted. If we
      // let that through, the timer would persist a stale snapshot (e.g. an
      // empty doc from a destroyed editor) and wipe the chapter on disk.
      if (!isMountedRef.current) return;
      pendingRef.current = { value };
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        if (!isMountedRef.current) return;
        if (pendingRef.current && !inFlightRef.current) {
          void doPersist(pendingRef.current.value);
        }
      }, debounceMs);
    },
    [debounceMs, doPersist],
  );

  const flush = useCallback(async () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (inFlightRef.current) {
      // The in-flight `finally` will pick up `pendingRef` automatically.
      return;
    }
    if (pendingRef.current) {
      await doPersist(pendingRef.current.value);
    }
  }, [doPersist]);

  return { schedule, flush, status };
}
