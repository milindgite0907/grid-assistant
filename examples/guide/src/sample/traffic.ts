import * as React from 'react';

export type TrafficEntry = {
  id: number;
  kind: 'summary' | 'chat';
  /** What the browser sent to the backend. */
  request: unknown;
  /** What the backend answered. */
  response: unknown;
};

// A tiny log of the stub's calls, so the guide can show the real JSON that crosses the wire.
let entries: TrafficEntry[] = [];
let counter = 0;
const listeners = new Set<() => void>();

export function recordTraffic(entry: Omit<TrafficEntry, 'id'>): void {
  entries = [...entries, { ...entry, id: ++counter }].slice(-20);
  listeners.forEach((listener) => listener());
}

export function useTraffic(): TrafficEntry[] {
  return React.useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => entries,
  );
}
