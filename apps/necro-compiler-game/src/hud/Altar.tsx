import type { ReactNode } from "react";
import type { EntityVisualState } from "../entities/entityTransition.ts";
import type { EntityTarget } from "../spells/entityIndex.ts";
import type { PendingSpell } from "../spells/spellState.ts";
import "./altar.css";
import { MonsterCard } from "./MonsterCard.tsx";

interface Props {
  readonly selected: EntityTarget | null;
  readonly visual: EntityVisualState;
  readonly pending: PendingSpell | null;
  readonly castEnabled: boolean;
  readonly undoEnabled: boolean;
  readonly onCast: () => void;
  readonly onUndo: () => void;
}

interface AltarButtonProps {
  readonly variant: "primary" | "secondary";
  readonly label: string;
  readonly shortcut: string;
  readonly keys: string;
  readonly disabled: boolean;
  readonly busy: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}

function AltarButton({ variant, label, shortcut, keys, disabled, busy, onClick, children }: AltarButtonProps) {
  return (
    <button
      type="button"
      className={`iw-btn-${variant}`}
      aria-label={`${label} (${shortcut})`}
      aria-keyshortcuts={keys}
      aria-busy={busy}
      disabled={disabled}
      onClick={onClick}
    >
      <span>{children}</span>
      <kbd className="iw-chip" aria-hidden="true">{shortcut}</kbd>
    </button>
  );
}

/** Bottom-center Altar: selected monster card plus the Cast and Undo buttons. */
export function Altar({ selected, visual, pending, castEnabled, undoEnabled, onCast, onUndo }: Props) {
  const active = pending !== null;
  return (
    <div
      className={active ? "iw-panel iw-panel--active iw-altar" : "iw-panel iw-altar"}
      data-tour="spell-bar"
      role="region"
      aria-label="Spell bar"
    >
      <MonsterCard target={selected} visual={visual} />
      <div className="iw-altar__actions">
        <AltarButton
          variant="primary"
          label="Cast Refactoring Spell"
          shortcut="Enter"
          keys="Enter"
          disabled={!castEnabled}
          busy={pending?.kind === "CAST"}
          onClick={onCast}
        >
          {pending?.kind === "CAST" ? "Casting…" : "Cast Refactoring Spell"}
        </AltarButton>
        <AltarButton
          variant="secondary"
          label="Undo Spell"
          shortcut="Ctrl/⌘+Z"
          keys="Control+Z Meta+Z"
          disabled={!undoEnabled}
          busy={pending?.kind === "UNDO"}
          onClick={onUndo}
        >
          {pending?.kind === "UNDO" ? "Undoing…" : "Undo Spell"}
        </AltarButton>
      </div>
    </div>
  );
}
