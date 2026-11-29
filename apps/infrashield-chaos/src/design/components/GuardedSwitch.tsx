import { useReducer, useState } from "react";
import type { JSX, KeyboardEvent } from "react";
import "./guardedSwitch.css";
import { guardedSwitchReducer } from "./guardedSwitchMachine";
import type { GuardedSwitchState } from "./guardedSwitchMachine";

export interface GuardedSwitchProps {
  readonly label: string;
  /** Accessible name of the switch button. */
  readonly ariaLabel: string;
  /** Called exactly once on entering `fired`. May return a promise; completion closes the cover. */
  readonly onFire: () => void | Promise<void>;
}

const STATUS_TEXT: Readonly<Record<GuardedSwitchState, string>> = {
  closed: "Cover closed",
  armed: "Armed: activate again to confirm, Esc cancels",
  fired: "Fired",
};

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function"
    && window.matchMedia("(prefers-reduced-motion: reduce)").matches === true;
}

export function GuardedSwitch({ label, ariaLabel, onFire }: GuardedSwitchProps): JSX.Element {
  const [state, dispatch] = useReducer(guardedSwitchReducer, "closed");
  const [reduced] = useState(prefersReducedMotion);

  const activate = (): void => {
    dispatch("ACTIVATE");
    if (state !== "armed") return;
    const finish = (): void => dispatch("COMPLETE");
    try {
      Promise.resolve(onFire()).then(finish, finish);
    } catch {
      finish();
    }
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key === "Escape" && state === "armed") {
      event.stopPropagation();
      dispatch("ESCAPE");
    }
  };

  return (
    <div className="is-switch-wrap" onKeyDown={onKeyDown}>
      <div className={reduced ? "is-switch is-switch--reduced" : "is-switch"} data-state={state}>
        <button
          type="button"
          className="is-switch__button is-label"
          aria-label={ariaLabel}
          data-state={state}
          onClick={activate}
        >
          {label}
        </button>
        <div className="is-switch__cover" aria-hidden="true" />
      </div>
      <span className="is-switch__status is-label" role="status">{STATUS_TEXT[state]}</span>
    </div>
  );
}
