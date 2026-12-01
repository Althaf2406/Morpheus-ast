import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INFRA_URL, NECRO_URL } from "../../urls";
import { BodiesSection } from "../BodiesSection";

class MockIO {
  constructor(readonly cb: IntersectionObserverCallback) {}
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
  takeRecords(): IntersectionObserverEntry[] {
    return [];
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

const css = (name: string): string => readFileSync(resolve(__dirname, "..", name), "utf8");

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("BodiesSection structure", () => {
  beforeEach(() => mockEnv(false));

  it("is the demo section with the left-aligned h2", () => {
    const { container } = render(<BodiesSection />);
    expect(container.querySelector("section")?.id).toBe("demo");
    const h2 = screen.getByRole("heading", { level: 2 });
    expect(h2.textContent).toBe("Three bodies, one skeleton");
    expect(css("bodiesSection.css")).toMatch(/\.bodies-head \.section-title\s*{[^}]*text-align:\s*left/);
  });

  it("renders two videos with autoplay, muted, loop, playsinline and a webp poster", () => {
    const { container } = render(<BodiesSection />);
    const videos = container.querySelectorAll("video");
    expect(videos).toHaveLength(2);
    videos.forEach((v) => {
      expect(v.hasAttribute("autoplay")).toBe(true);
      expect(v.muted).toBe(true);
      expect(v.hasAttribute("loop")).toBe(true);
      expect(v.hasAttribute("playsinline")).toBe(true);
      expect(v.getAttribute("poster")).toMatch(/\.webp$/);
    });
  });

  it("fixes the row aspect ratio and covers the frame in CSS", () => {
    expect(css("bodiesSection.css")).toMatch(/\.bodies-row\s*{[^}]*aspect-ratio:\s*32 \/ 9/);
    expect(css("bodyVideo.css")).toMatch(/aspect-ratio:\s*16 \/ 9/);
    expect(css("bodyVideo.css")).toMatch(/\.body-video-media\s*{[^}]*object-fit:\s*cover/);
  });

  it("never hides the poster: only the clip may be transparent", () => {
    const text = css("bodyVideo.css");
    expect(text).not.toMatch(/body-video-poster[^{]*{[^}]*(opacity|visibility|display:\s*none)/);
    expect(text).toMatch(/\.body-video-clip\[data-ready="false"\]\s*{\s*opacity:\s*0/);
  });
  it("has an aria-hidden spine and no hr", () => {
    const { container } = render(<BodiesSection />);
    expect(container.querySelector(".spine-line")?.getAttribute("aria-hidden")).toBe("true");
    expect(container.querySelector("hr")).toBeNull();
  });

  it("sets data-expanded on hover and focus, and clears it on leave", () => {
    const { container } = render(<BodiesSection />);
    const row = container.querySelector(".bodies-row") as HTMLElement;
    const necro = container.querySelector(".bodies-half--necro") as HTMLElement;
    const infra = container.querySelector(".bodies-half--infra") as HTMLElement;
    fireEvent.mouseEnter(necro);
    expect(row.getAttribute("data-expanded")).toBe("necro");
    fireEvent.mouseLeave(necro);
    expect(row.hasAttribute("data-expanded")).toBe(false);
    fireEvent.focus(infra);
    expect(row.getAttribute("data-expanded")).toBe("infra");
  });
});

describe("Caption_CTA", () => {
  beforeEach(() => mockEnv(false));

  it("has the expected copy, classes and hrefs", () => {
    render(<BodiesSection />);
    const necro = screen.getByRole("link", { name: "Enter the crypt →" });
    const infra = screen.getByRole("link", { name: "Open the control room →" });
    expect(necro.getAttribute("href")).toBe(NECRO_URL);
    expect(infra.getAttribute("href")).toBe(INFRA_URL);
    expect(necro.className).toContain("body-video-cta--necro");
    expect(infra.className).toContain("body-video-cta--infra");
  });

  it("uses ember and tag colors, with no pill radius", () => {
    const text = css("bodyVideo.css");
    expect(text).toMatch(/--necro\s*{[^}]*var\(--ember\)/);
    expect(text).toMatch(/--infra\s*{[^}]*var\(--tag-yellow\)[^}]*var\(--tag-black\)|--infra\s*{[^}]*var\(--tag-black\)[^}]*var\(--tag-yellow\)/);
    const radii = [...text.matchAll(/border-radius:\s*([^;]+);/g)].map((m) => m[1]);
    expect(radii.length).toBeGreaterThan(0);
    radii.forEach((r) => expect(r).toBe("0"));
  });
});
