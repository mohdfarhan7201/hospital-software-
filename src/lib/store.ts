"use client";

import { useCallback, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { diff, Op } from "@/lib/syncOps";

/**
 * Shared state saved in MongoDB through /api/data. Every component using the
 * same key sees the same value, and changes made on other computers arrive by
 * polling. A few per-screen preferences stay in the browser.
 */

const PREFIX = "nuvertos:";
const LOCAL_KEYS = new Set(["sidebarCollapsed", "branchId"]);
const POLL_MS = 4000;

const cache = new Map<string, unknown>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
/** Keys that already exist in the database. */
const serverKeys = new Set<string>();

let revision = -1;
let pending = 0;
let queue: Promise<void> = Promise.resolve();
let timer: number | undefined;
let generation = 0;
let onSignedOut = () => {};

export const setSignedOutHandler = (handler: () => void) => {
  onSignedOut = handler;
};

function read<T>(key: string, seed: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  if (!LOCAL_KEYS.has(key) || typeof window === "undefined") return seed;
  let value = seed;
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (raw !== null) value = JSON.parse(raw) as T;
  } catch {
    // corrupted or unavailable storage: fall back to the seed
  }
  cache.set(key, value);
  return value;
}

/** Fetches the latest data. Returns false if the server could not be reached. */
async function pull(force = false): Promise<boolean> {
  const started = generation;
  try {
    const response = await fetch(`/api/data?rev=${force ? "" : revision}`, { cache: "no-store" });
    if (response.status === 401) {
      onSignedOut();
      return false;
    }
    if (!response.ok) return false;
    const body = await response.json();
    // Skip stale answers while local changes are still on their way.
    if (body.unchanged || pending || started !== generation) return true;
    revision = body.rev;
    for (const key of [...cache.keys()]) if (!LOCAL_KEYS.has(key)) cache.delete(key);
    serverKeys.clear();
    Object.entries(body.data).forEach(([key, value]) => {
      cache.set(key, value);
      serverKeys.add(key);
    });
    emit();
    return true;
  } catch {
    return false;
  }
}

function warnUnsaved(event: BeforeUnloadEvent) {
  if (pending) event.preventDefault();
}

export async function startSync() {
  stopSync();
  const ok = await pull(true);
  if (!ok) return false;
  timer = window.setInterval(() => {
    if (document.visibilityState === "visible" && !pending) void pull();
  }, POLL_MS);
  window.addEventListener("beforeunload", warnUnsaved);
  return true;
}

export function stopSync() {
  generation++;
  window.clearInterval(timer);
  window.removeEventListener("beforeunload", warnUnsaved);
  revision = -1;
  serverKeys.clear();
  for (const key of [...cache.keys()]) if (!LOCAL_KEYS.has(key)) cache.delete(key);
  emit();
}

function send(key: string, init: unknown, ops: Op[]) {
  pending++;
  generation++;
  queue = queue.then(async () => {
    let problem = "";
    try {
      const response = await fetch("/api/data", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key, init, ops }),
      });
      if (response.status === 401) onSignedOut();
      if (!response.ok) problem = (await response.json().catch(() => ({}))).error || "Could not save";
    } catch {
      problem = "No connection to the server";
    }
    pending--;
    if (problem) toast.error(`Not saved: ${problem}`, { duration: 8000 });
    // Reload after a refusal (to undo the screen) and after account edits.
    if (!pending && (problem || key === "userAccounts")) await pull(true);
  });
}

/** Resolves once every change made so far has reached the server. */
export const whenSaved = () => queue;

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export type StoreSetter<T> = (next: T | ((prev: T) => T)) => void;

/** `seed` must be a stable reference (module constant or imported sample data). */
export function useStore<T>(key: string, seed: T): [T, StoreSetter<T>] {
  const value = useSyncExternalStore(
    subscribe,
    () => read(key, seed),
    () => seed
  );
  const setValue = useCallback<StoreSetter<T>>(
    (next) => {
      const prev = read(key, seed);
      const updated = typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      cache.set(key, updated);
      emit();
      if (LOCAL_KEYS.has(key)) {
        try {
          window.localStorage.setItem(PREFIX + key, JSON.stringify(updated));
        } catch {
          // quota or private mode: keep the in-memory copy
        }
        return;
      }
      const ops = diff(prev, updated);
      // The first write of a key also uploads its starting data.
      if (!ops.length) return;
      send(key, serverKeys.has(key) ? undefined : prev, ops);
      serverKeys.add(key);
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
