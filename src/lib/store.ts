"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Browser-persisted shared state (demo data layer, no backend).
 * Every component using the same key sees the same value, and the value
 * survives page navigation and refresh.
 */

const PREFIX = "nuvertos:";
const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();

function read<T>(key: string, seed: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let value = seed;
  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(PREFIX + key);
      if (raw !== null) value = JSON.parse(raw) as T;
    } catch {
      // corrupted or unavailable storage: fall back to the seed
    }
    cache.set(key, value);
  }
  return value;
}

function write<T>(key: string, value: T) {
  cache.set(key, value);
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // quota or private mode: keep the in-memory copy
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key === null) cache.clear();
    else if (e.key.startsWith(PREFIX)) cache.delete(e.key.slice(PREFIX.length));
    else return;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export type StoreSetter<T> = (next: T | ((prev: T) => T)) => void;

/** `seed` must be a stable reference (module constant or imported mock data). */
export function useStore<T>(key: string, seed: T): [T, StoreSetter<T>] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, seed),
    () => seed
  );
  const setValue = useCallback<StoreSetter<T>>(
    (next) => {
      const prev = read(key, seed);
      write(key, typeof next === "function" ? (next as (p: T) => T)(prev) : next);
    },
    [key, seed]
  );
  return [value, setValue];
}

const noopSubscribe = () => () => {};

/** False on the server and during hydration, true afterwards. */
export function useHydrated() {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
}

export function newId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/** Local calendar date as YYYY-MM-DD. */
export function todayISO() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Clears all demo records and reloads with the original sample data. */
export function resetDemoData() {
  Object.keys(window.localStorage)
    .filter((k) => k.startsWith(PREFIX) && k !== PREFIX + "auth")
    .forEach((k) => window.localStorage.removeItem(k));
  window.location.reload();
}
