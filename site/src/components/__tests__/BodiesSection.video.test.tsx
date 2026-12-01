import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BodiesSection } from "../BodiesSection";

const instances: MockIO[] = [];

class MockIO {
  constructor(readonly cb: IntersectionObserverCallback) {
    instances.push(this);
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

function mockEnv(reduce: boolean): void {
  vi.stubGlobal("IntersectionObserver", MockIO);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("prefers-reduced-motion"),
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

const fire = (i: number, on: boolean): void => {
  act(() => instances[i]?.fire(on));
};

let play: ReturnType<typeof vi.spyOn>;
let pause: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  instances.length = 0;
  play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  pause = vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("BodiesSection reduced motion", () => {
  beforeEach(() => mockEnv(true));

  it("shows posters only, with no sources, playback or Pause_Control", () => {
    const { container } = render(<BodiesSection />);
    expect(container.querySelector("video")).toBeNull();
    expect(container.querySelector("source")).toBeNull();
    const imgs = container.querySelectorAll("img");
    expect(imgs).toHaveLength(2);
    imgs.forEach((img) => expect(img.getAttribute("src")).toMatch(/\.webp$/));
    expect(screen.queryByRole("button")).toBeNull();
    expect(instances).toHaveLength(0);
    expect(play).not.toHaveBeenCalled();
  });
});

describe("BodiesSection playback", () => {
  beforeEach(() => mockEnv(false));

  it("attaches sources lazily, only once near the viewport", () => {
    const { container } = render(<BodiesSection />);
    expect(container.querySelector("source")).toBeNull();
    fire(0, true);
    const first = container.querySelectorAll(".body-video--necro source");
    expect(first).toHaveLength(2);
    expect(first[0]?.getAttribute("src")).toMatch(/\.webm$/);
    expect(container.querySelectorAll(".body-video--infra source")).toHaveLength(0);
  });

  it("pauses when off screen and resumes when back on screen", () => {
    render(<BodiesSection />);
    fire(0, true);
    expect(play).toHaveBeenCalledTimes(1);
    fire(0, false);
    expect(pause).toHaveBeenCalled();
    play.mockClear();
    fire(0, true);
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("keeps the poster when a source or video errors", () => {
    const { container } = render(<BodiesSection />);
    fire(0, true);
    fireEvent.error(container.querySelector(".body-video--necro source") as Element);
    expect(container.querySelector(".body-video--necro video")).toBeNull();
    expect(container.querySelector(".body-video--necro img")?.getAttribute("src")).toMatch(/\.webp$/);
    fireEvent.error(container.querySelector(".body-video--infra video") as Element);
    expect(container.querySelector(".body-video--infra img")).not.toBeNull();
  });
});

describe("Pause_Control", () => {
  beforeEach(() => mockEnv(false));

  it("is named by the Pause/Resume template", () => {
    render(<BodiesSection />);
    expect(screen.getByRole("button", { name: "Pause Necro Compiler video" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Pause InfraShield video" })).toBeTruthy();
  });

  it("is keyboard operable and toggles pause and resume", () => {
    render(<BodiesSection />);
    fire(0, true);
    const btn = screen.getByRole("button", { name: "Pause Necro Compiler video" });
    expect(btn.tagName).toBe("BUTTON");
    expect(btn.getAttribute("type")).toBe("button");
    expect(btn.tabIndex).toBeGreaterThanOrEqual(0);
    act(() => btn.focus());
    expect(document.activeElement).toBe(btn);
    pause.mockClear();
    fireEvent.click(btn); // native buttons turn Enter and Space into click
    expect(screen.getByRole("button", { name: "Resume Necro Compiler video" })).toBe(btn);
    expect(pause).toHaveBeenCalled();
    play.mockClear();
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-label")).toBe("Pause Necro Compiler video");
    expect(play).toHaveBeenCalledTimes(1);
  });

  it("does not resume a user-paused video when it re-enters the viewport", () => {
    render(<BodiesSection />);
    fire(0, true);
    fireEvent.click(screen.getByRole("button", { name: "Pause Necro Compiler video" }));
    play.mockClear();
    fire(0, false);
    fire(0, true);
    expect(play).not.toHaveBeenCalled();
  });
});
