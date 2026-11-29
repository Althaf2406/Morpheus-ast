// @vitest-environment jsdom
/**
 * App wiring: loading screen, engine failure, scene boundary and sibling-region isolation.
 *
 * Feature: first-impression-resilience, Property 8: A failing region never unmounts its siblings
 * **Validates: Requirements 1.4, 1.6, 1.7, 5.3, 5.6, 7.9**
 */
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFake, Probe, resetFailures, triggerFailure } from "./wiringFixtures.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ctl = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("../engine/webglProbe.ts", () => ({ probeWebGL: () => ({ ok: true }) }));
vi.mock("../adapter.ts", () => ({ createInfraShieldAdapter: ctl.create }));
vi.mock("../components/city/CyberCityScene.tsx", () => ({
  CyberCityScene: ({ onReady }: { readonly onReady?: () => void }) => <Probe id="scene" onMount={onReady} />,
}));
vi.mock("../components/panels/CityPanels.tsx", () => ({ CityPanels: () => <Probe id="panels" /> }));
vi.mock("../components/load/LoadDialog.tsx", () => ({ LoadDialog: () => <Probe id="dialog" /> }));

import App from "../App.tsx";

let root: Root | null = null;
let host: HTMLElement;
const settle = (): Promise<void> => act(async () => { await new Promise<void>((r) => setTimeout(r, 30)); });
const byId = (id: string): HTMLElement | null => host.querySelector(`[data-testid="${id}"]`);
const click = (el: HTMLElement | null): void => { act(() => el?.click()); };
const loadingScreen = (): Element | null => host.querySelector('[aria-live="polite"]');

async function mount(): Promise<void> {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
  act(() => root?.render(<App />));
  await settle();
}
function setReducedMotion(reduced: boolean): void {
  window.matchMedia = ((query: string) =>
    ({ matches: reduced && query.includes("reduce"), media: query })) as typeof window.matchMedia;
}

beforeEach(() => {
  resetFailures();
  ctl.create.mockReset();
  ctl.create.mockReturnValue(createFake());
  setReducedMotion(false);
  vi.stubGlobal("localStorage", { getItem: () => "1", setItem: () => undefined });
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("App wiring", () => {
  it("removes the loading screen once the scene is ready", async () => {
    await mount();
    expect(byId("scene")).not.toBeNull();
    expect(loadingScreen()).toBeNull();
  });

  it("shows the CLI command when the engine fails", async () => {
    ctl.create.mockImplementation(() => { throw new Error("wasm missing"); });
    await mount();
    expect(host.textContent).toContain("wasm missing");
    expect(host.textContent).toContain("pnpm morpheus scan owner/repo — see README");
  });

  it("mounts the fallback view when the scene throws", async () => {
    triggerFailure("scene");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await mount();
    expect(host.querySelector('main[aria-label="2D findings view"]')).not.toBeNull();
    // The 3D-only panels are hidden while the fallback is shown.
    expect(byId("panels")).toBeNull();
  });

  it("renders the loading indicator without animation under reduced motion", async () => {
    ctl.create.mockReturnValue({ ...createFake(), loadSampleRepository: () => new Promise(() => undefined) });
    setReducedMotion(true);
    await mount();
    expect(loadingScreen()).not.toBeNull();
    expect(host.querySelector("style")).toBeNull();
    expect(host.innerHTML).not.toContain("animation");
  });
});

describe("Property 8: a failing region never unmounts its siblings", () => {
  it("keeps the other two regions mounted and interactive", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await fc.assert(
      fc.asyncProperty(fc.constantFrom("scene", "panels", "dialog"), async (failed) => {
        resetFailures();
        await mount();
        click(Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "Load your code") ?? null);
        // A failed scene swaps in the fallback view, which hides the 3D-only panels by design.
        const siblings = ["scene", "panels", "dialog"].filter((id) => id !== failed && !(failed === "scene" && id === "panels"));
        siblings.forEach((id) => click(byId(id)));
        act(() => triggerFailure(failed));
        await settle();
        const alive = siblings.every((id) => byId(id)?.textContent === `${id}:1`);
        siblings.forEach((id) => click(byId(id)));
        const interactive = siblings.every((id) => byId(id)?.textContent === `${id}:2`);
        act(() => root?.unmount());
        root = null;
        host.remove();
        return alive && interactive;
      }),
      { numRuns: 6 },
    );
  });
});
