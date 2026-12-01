import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BodiesSection } from "../BodiesSection";

class IdleObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}
function mockEnv(): void {
  vi.stubGlobal("IntersectionObserver", IdleObserver);
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}
beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
  vi.spyOn(HTMLMediaElement.prototype, "load").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
describe("BodiesSection poster first", () => {
  beforeEach(mockEnv);
  it("paints a poster img before any source loads, and keeps it beneath the video", () => {
    const { container } = render(<BodiesSection />);
    for (const world of ["necro", "infra"]) {
      const root = container.querySelector(`.body-video--${world}`) as HTMLElement;
      const img = root.querySelector("img.body-video-poster") as HTMLImageElement;
      expect(img.getAttribute("src")).toMatch(/\.webp$/);
      expect(img.getAttribute("width")).toBe("1280");
      expect(img.getAttribute("height")).toBe("720");
      expect(img.getAttribute("alt")).toBeTruthy();
      const video = root.querySelector("video") as HTMLVideoElement;
      expect(video.getAttribute("data-ready")).toBe("false");
      expect(root.querySelectorAll("source")).toHaveLength(0);
      expect(img.compareDocumentPosition(video) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }
  });
  it("marks the clip ready on loadeddata and leaves the poster in place", () => {
    const { container } = render(<BodiesSection />);
    const video = container.querySelector(".body-video--necro video") as HTMLVideoElement;
    fireEvent.loadedData(video);
    expect(video.getAttribute("data-ready")).toBe("true");
    expect(container.querySelector(".body-video--necro img.body-video-poster")).not.toBeNull();
  });
});
