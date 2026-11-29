import { useEffect, useState } from "react";
import { vi } from "vitest";
import type { DungeonLayout } from "../adapter.ts";

// --- Failure store: a region's probe throws on render once its id is marked failing ---
const failing = new Set<string>();
const listeners = new Set<() => void>();

export const resetFailures = (): void => { failing.clear(); };
export function triggerFailure(id: string): void {
  failing.add(id);
  listeners.forEach((notify) => notify());
}

/** Stands in for a region's real content; counts clicks so tests can tell it was never remounted. */
export function Probe({ id, onMount }: { readonly id: string; readonly onMount?: () => void }) {
  const [clicks, setClicks] = useState(0);
  const [, rerender] = useState(0);
  useEffect(() => {
    const notify = (): void => rerender((n) => n + 1);
    listeners.add(notify);
    return () => { listeners.delete(notify); };
  }, []);
  useEffect(() => { onMount?.(); }, [onMount]);
  if (failing.has(id)) throw new Error(`${id} boom`);
  return <button type="button" data-testid={id} onClick={() => setClicks(clicks + 1)}>{`${id}:${clicks}`}</button>;
}

// --- Fake adapter ---
export const SAMPLE: DungeonLayout = { rooms: [], corridors: [], totalEntities: 0, bossRoomIds: [] };

export function createFake() {
  return {
    loadSampleRepository: vi.fn(async () => SAMPLE),
    parseRepositoryRef: vi.fn(() => null),
    loadFromGitHub: vi.fn(),
    loadFromCandidates: vi.fn(),
    backToSample: vi.fn(async () => SAMPLE),
    isLoadedRepositoryActive: vi.fn(() => false),
    getTelemetry: vi.fn(),
    getFindings: vi.fn(() => []),
    buildDungeonLayout: vi.fn(() => SAMPLE),
  };
}
