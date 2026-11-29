import type { JSX } from "react";
import "../controls.css";

export type PushButtonKind = "patch" | "rollback";

export interface PushButtonProps {
  readonly kind: PushButtonKind;
  readonly label: string;
  readonly onClick: () => void;
  readonly disabled?: boolean;
}

/** Illuminated push button: Apply Patch in safe green, Rollback in caution yellow. */
export function PushButton({ kind, label, onClick, disabled = false }: PushButtonProps): JSX.Element {
  return (
    <button
      type="button"
      className={`is-control is-push is-push--${kind}`}
      onClick={onClick}
      disabled={disabled}
    >
      {label}
    </button>
  );
}
