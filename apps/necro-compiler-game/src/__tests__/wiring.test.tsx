// @vitest-environment jsdom
/**
 * App wiring: loading screen, engine failure, scene boundary and sibling-region isolation.
 *
 * Feature: first-impression-resilience, Property 8: A failing region never unmounts its siblings
 * **Validates: Requirements 1.4, 1.6, 1.7, 5.3, 5.6, 7.9**
 */
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import fc from "fast-check";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFake, Probe, resetFailures, triggerFailure } from "./wiringFixtures.tsx";

const ctl = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("../engine/webglProbe.ts", () => ({ probeWebGL: () => ({ ok: true }) }));
vi.mock("../adapter.ts", () => ({ createNecroAdapter: ctl.create }));
vi.mock("../components/dungeon/DungeonScene.tsx", () => ({
  DungeonScene: ({ onReady }: { readonly onReady?: () => void }) => <Probe id="scene" onMount={onReady} />,
}));
vi.mock("../components/panels/DungeonPanels.tsx", () => ({ DungeonPanels: () => <Probe id="panels" /> }));
vi.mock("../hud/load/LoadDialog.tsx", () => ({ LoadDialog: () => <Probe id="dialog" /> }));

import App from "../App.tsx";

const settle = (): Promise<void> => act(async () => { await new Promise<void>((r) => setTimeout(r, 30)); });
const probe = (id: string): HTMLElement | null => screen.queryByTestId(id);
const loadingScreen = (): Element | null => document.querySelector(".hud-loading");

async function mount(): Promise<void> {
  render(<App />);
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
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("App wiring", () => {
  it("removes the loading screen once the scene is ready", async () => {
    await mount();
    expect(probe("scene")).not.toBeNull();
    expect(loadingScreen()).toBeNull();
  });

  it("shows the CLI command when the engine fails", async () => {
    ctl.create.mockImplementation(() => { throw new Error("wasm missing"); });
    await mount();
    expect(document.body.textContent).toContain("wasm missing");
    expect(document.body.textContent).toContain("pnpm morpheus scan owner/repo — see README");
  });

  it("mounts the fallback view when the scene throws", async () => {
    triggerFailure("scene");
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await mount();
    expect(screen.getByRole("main", { name: "2D findings view" })).toBeTruthy();
    // The 3D-only panels are hidden while the fallback is shown.
    expect(probe("panels")).toBeNull();
  });

  it("renders the loading text without the pulse class under reduced motion", async () => {
    ctl.create.mockReturnValue({ ...createFake(), loadSampleRepository: () => new Promise(() => undefined) });
    setReducedMotion(true);
    await mount();
    expect(loadingScreen()).not.toBeNull();
    expect(document.querySelector(".hud-loading__text--pulse")).toBeNull();
  });
});

describe("Property 8: a failing region never unmounts its siblings", () => {
  it("keeps the other two regions mounted and interactive", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await fc.assert(
      fc.asyncProperty(fc.constantFrom("scene", "panels", "dialog"), async (failed) => {
        cleanup();
        resetFailures();
        await mount();
        fireEvent.click(screen.getByRole("button", { name: "Load your code" }));
        // A failed scene swaps in the fallback view, which hides the 3D-only panels by design.
        const siblings = ["scene", "panels", "dialog"].filter((id) => id !== failed && !(failed === "scene" && id === "panels"));
        siblings.forEach((id) => fireEvent.click(probe(id) as HTMLElement));
        act(() => triggerFailure(failed));
        await settle();
        const alive = siblings.every((id) => probe(id)?.textContent === `${id}:1`);
        siblings.forEach((id) => fireEvent.click(probe(id) as HTMLElement));
        return alive && siblings.every((id) => probe(id)?.textContent === `${id}:2`);
      }),
      { numRuns: 6 },
    );
  });
});
