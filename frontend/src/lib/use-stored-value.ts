"use client";

/**
 * A localStorage-backed value, as an external store.
 *
 * The plain alternative is `useState` + an effect, and it is wrong twice: the
 * initializer reads storage only on the client (a hydration mismatch), and
 * writing the first render back to storage can erase the saved value before it
 * is ever read. `useSyncExternalStore` is built for exactly this: the server
 * snapshot is the fallback, the client snapshot is the saved value, and a
 * storage event keeps other tabs in step.
 *
 * Values are JSON, so a list or a small settings object works as well as a
 * string. Storage being unavailable (private mode) simply means the fallback.
 */

import { useCallback, useMemo, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = () => listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function snapshot(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function useStoredValue<T>(key: string, fallback: T): [T, (next: T) => void] {
  const raw = useSyncExternalStore(
    subscribe,
    () => snapshot(key),
    () => null,
  );

  const value = useMemo(() => {
    if (raw === null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }, [fallback, raw]);

  const set = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* The page still works without remembering. */
      }
      emit();
    },
    [key],
  );

  return [value, set];
}
