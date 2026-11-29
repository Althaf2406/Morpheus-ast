// @vitest-environment jsdom
/**
 * Control components: FaultSelector keyboard access, GuardedSwitch flow, PushButton, Led, 44px targets and focus ring.
 * **Validates: Requirements 5.1, 5.2, 5.3, 5.4, 5.5, 5.6**
 */
import { act, useState } from "react";
import type { JSX } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readSource } from "../../__tests__/srcFiles.ts";
import { FaultSelector } from "../FaultSelector.tsx";
import { GuardedSwitch } from "../GuardedSwitch.tsx";
import { Led } from "../Led.tsx";
import { PushButton } from "../PushButton.tsx";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function render(node: JSX.Element): void {
  act(() => root.render(node));
}
function press(el: Element, key: string): void {
  act(() => {
    el.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });
}
function click(el: Element): void {
  act(() => (el as HTMLElement).click());
}

// --- FaultSelector ---
const OPTIONS = ["A", "B", "C", "D"] as const;
type Opt = (typeof OPTIONS)[number];

function Harness({ initial, spy }: { readonly initial: Opt; readonly spy?: (v: Opt) => void }): JSX.Element {
  const [value, setValue] = useState<Opt>(initial);
  return (
    <FaultSelector
      options={OPTIONS}
      value={value}
      ariaLabel="Fault type"
      onChange={(v) => {
        spy?.(v);
        setValue(v);
      }}
    />
  );
}
const radios = (): HTMLButtonElement[] => [...host.querySelectorAll<HTMLButtonElement>('[role="radio"]')];

describe("FaultSelector", () => {
  it("is a radiogroup with a single tab stop on the checked option", () => {
    render(<Harness initial="B" />);
    expect(host.querySelector('[role="radiogroup"]')?.getAttribute("aria-label")).toBe("Fault type");
    expect(radios().map((r) => r.tabIndex)).toEqual([-1, 0, -1, -1]);
    expect(radios().map((r) => r.getAttribute("aria-checked"))).toEqual(["false", "true", "false", "false"]);
  });

  it("arrow keys move selection and focus, without wrapping", () => {
    render(<Harness initial="A" />);
    press(radios()[0] as HTMLElement, "ArrowLeft");
    expect(radios()[0]?.getAttribute("aria-checked")).toBe("true");
    press(radios()[0] as HTMLElement, "ArrowRight");
    expect(radios()[1]?.getAttribute("aria-checked")).toBe("true");
    expect(document.activeElement).toBe(radios()[1]);
    press(radios()[1] as HTMLElement, "ArrowDown");
    expect(radios()[2]?.getAttribute("aria-checked")).toBe("true");
    press(radios()[2] as HTMLElement, "ArrowUp");
    expect(radios()[1]?.getAttribute("aria-checked")).toBe("true");
  });

  it("Home and End jump to the ends, and the tab stop follows", () => {
    render(<Harness initial="B" />);
    press(radios()[1] as HTMLElement, "End");
    expect(radios().map((r) => r.tabIndex)).toEqual([-1, -1, -1, 0]);
    expect(document.activeElement).toBe(radios()[3]);
    press(radios()[3] as HTMLElement, "Home");
    expect(radios().map((r) => r.tabIndex)).toEqual([0, -1, -1, -1]);
  });

  it("does not call onChange when navigation stays on the same option", () => {
    const spy = vi.fn();
    render(<Harness initial="D" spy={spy} />);
    press(radios()[3] as HTMLElement, "End");
    press(radios()[3] as HTMLElement, "ArrowRight");
    expect(spy).not.toHaveBeenCalled();
  });

  it("click selects an option", () => {
    render(<Harness initial="A" />);
    click(radios()[2] as Element);
    expect(radios()[2]?.getAttribute("aria-checked")).toBe("true");
  });
});

// --- GuardedSwitch ---
describe("GuardedSwitch", () => {
  const sw = (): HTMLButtonElement => host.querySelector("button.is-switch__button") as HTMLButtonElement;
  const status = (): string => host.querySelector('[role="status"]')?.textContent ?? "";

  it("starts closed; first click arms without firing", () => {
    const onFire = vi.fn();
    render(<GuardedSwitch label="Inject" ariaLabel="Inject fault" onFire={onFire} />);
    expect(sw().getAttribute("aria-label")).toBe("Inject fault");
    expect(sw().dataset.state).toBe("closed");
    click(sw());
    expect(sw().dataset.state).toBe("armed");
    expect(onFire).not.toHaveBeenCalled();
  });

  it("second click fires onFire exactly once and the cover closes afterwards", async () => {
    const onFire = vi.fn();
    render(<GuardedSwitch label="Inject" ariaLabel="Inject fault" onFire={onFire} />);
    click(sw());
    click(sw());
    await act(async () => {
      await Promise.resolve();
    });
    expect(onFire).toHaveBeenCalledTimes(1);
    expect(sw().dataset.state).toBe("closed");
  });

  it("Escape in the armed state cancels without firing", () => {
    const onFire = vi.fn();
    render(<GuardedSwitch label="Inject" ariaLabel="Inject fault" onFire={onFire} />);
    click(sw());
    press(sw(), "Escape");
    expect(sw().dataset.state).toBe("closed");
    click(sw());
    expect(sw().dataset.state).toBe("armed");
    expect(onFire).not.toHaveBeenCalled();
  });

  it("Escape while closed does not stop propagation", () => {
    const outer = vi.fn();
    host.addEventListener("keydown", outer);
    render(<GuardedSwitch label="Inject" ariaLabel="Inject fault" onFire={vi.fn()} />);
    press(sw(), "Escape");
    expect(outer).toHaveBeenCalled();
  });

  it("announces the state in a status region", () => {
    render(<GuardedSwitch label="Inject" ariaLabel="Inject fault" onFire={vi.fn()} />);
    expect(status()).toBe("Cover closed");
    click(sw());
    expect(status()).toMatch(/^Armed/);
  });

  it("a rejecting onFire still closes the cover", async () => {
    render(<GuardedSwitch label="Inject" ariaLabel="Inject fault" onFire={() => Promise.reject(new Error("x"))} />);
    click(sw());
    click(sw());
    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });
    expect(sw().dataset.state).toBe("closed");
  });
});

// --- PushButton ---
describe("PushButton", () => {
  it("renders the kind modifier and calls onClick", () => {
    const onClick = vi.fn();
    render(<PushButton kind="patch" label="Apply Patch" onClick={onClick} />);
    const b = host.querySelector("button") as HTMLButtonElement;
    expect(b.className).toBe("is-control is-push is-push--patch");
    expect(b.textContent).toBe("Apply Patch");
    click(b);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("rollback kind, and disabled blocks clicks", () => {
    const onClick = vi.fn();
    render(<PushButton kind="rollback" label="Rollback" onClick={onClick} disabled />);
    const b = host.querySelector("button") as HTMLButtonElement;
    expect(b.className).toContain("is-push--rollback");
    expect(b.disabled).toBe(true);
    click(b);
    expect(onClick).not.toHaveBeenCalled();
  });
});

// --- Led ---
describe("Led", () => {
  const led = (): HTMLElement => host.querySelector(".is-led") as HTMLElement;

  it("is decorative without a label", () => {
    render(<Led state="steady" tone="danger" reducedMotion={false} />);
    expect(led().getAttribute("aria-hidden")).toBe("true");
    expect(led().className).toBe("is-led is-led--steady is-led--danger");
  });

  it("exposes an img role with the label", () => {
    render(<Led state="off" label="Patch applied" reducedMotion={false} />);
    expect(led().getAttribute("role")).toBe("img");
    expect(led().getAttribute("aria-label")).toBe("Patch applied");
    expect(led().className).toBe("is-led is-led--off is-led--safe");
  });

  it("blinks normally and falls back to steady under reduced motion", () => {
    render(<Led state="blinking" tone="caution" reducedMotion={false} />);
    expect(led().className).toContain("is-led--blinking");
    render(<Led state="blinking" tone="caution" reducedMotion />);
    expect(led().className).toContain("is-led--steady");
    expect(led().className).not.toContain("is-led--blinking");
  });
});

// --- CSS: 44px targets and focus ring ---
describe("control CSS", () => {
  const rule = (css: string, selector: string): string => {
    const start = css.indexOf(`${selector} {`);
    return start < 0 ? "" : css.slice(start, css.indexOf("}", start));
  };

  it("every interactive control has a 44px minimum target", () => {
    const targets: readonly [string, string][] = [
      ["design/controls.css", ".is-control"],
      ["design/components/faultSelector.css", ".is-selector__seg"],
    ];
    for (const [file, selector] of targets) {
      const body = rule(readSource(file), selector);
      expect(body, `${file} ${selector}`).toMatch(/min-width:\s*44px/);
      expect(body, `${file} ${selector}`).toMatch(/min-height:\s*44px/);
    }
    const sw = readSource("design/components/guardedSwitch.css");
    expect(rule(sw, ".is-switch__button,\n.is-switch__reset")).toMatch(/min-height:\s*44px/);
    expect(rule(sw, ".is-switch__button,\n.is-switch__reset")).toMatch(/min-width:\s*44px/);
  });

  it("focus-visible uses a caution outline on every control", () => {
    const files = ["design/controls.css", "design/components/faultSelector.css", "design/components/guardedSwitch.css"];
    for (const file of files) {
      const css = readSource(file);
      expect(css, file).toMatch(/:focus-visible\s*{[^}]*outline:\s*2px solid var\(--is-caution\)/);
    }
  });
});
