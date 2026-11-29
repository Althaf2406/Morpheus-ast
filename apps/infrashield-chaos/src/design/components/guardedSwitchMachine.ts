/** Guarded_Switch state machine: pure, total over every state and action. */
export type GuardedSwitchState = "closed" | "armed" | "fired";
export type GuardedSwitchAction = "ACTIVATE" | "ESCAPE" | "COMPLETE";

export const GUARDED_SWITCH_STATES: readonly GuardedSwitchState[] = ["closed", "armed", "fired"];
export const GUARDED_SWITCH_ACTIONS: readonly GuardedSwitchAction[] = ["ACTIVATE", "ESCAPE", "COMPLETE"];

export function guardedSwitchReducer(
  state: GuardedSwitchState,
  action: GuardedSwitchAction,
): GuardedSwitchState {
  switch (action) {
    case "ACTIVATE":
      if (state === "closed") return "armed";
      if (state === "armed") return "fired";
      return state;
    case "ESCAPE":
      return state === "armed" ? "closed" : state;
    case "COMPLETE":
      return "closed";
  }
}
