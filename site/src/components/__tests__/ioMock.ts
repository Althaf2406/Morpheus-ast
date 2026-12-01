import { act } from "@testing-library/react";
import { vi } from "vitest";
/** Shared IntersectionObserver / matchMedia mocks for property tests of the motion components. */
export const observers: MockObserver[] = [];
export class MockObserver {
  constructor(readonly cb: IntersectionObserverCallback) {
    observers.push(this);
  }
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
  }
  fire(isIntersecting: boolean): void {
    this.cb([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
  }
}
export function installMotionMocks(reduce: boolean): void {
  observers.length = 0;
  vi.stubGlobal("IntersectionObserver", MockObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}
/** Fires an intersection entry on the observer at `index` inside act(). */
export function fireEntry(index: number, isIntersecting: boolean): void {
  act(() => observers[index]?.fire(isIntersecting));
}
