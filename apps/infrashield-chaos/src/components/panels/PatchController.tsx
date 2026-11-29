import type { CSSProperties } from "react";
import { PushButton } from "../../design/components/PushButton.tsx";
// --- Types ---
interface Props {
  readonly hasPatch:       boolean;
  readonly isPatchApplied: boolean;
  readonly onApplyPatch:   () => void;
  readonly onRollback:     () => void;
}
// --- Styles (tokens only) ---
const CARD: CSSProperties = { padding: "4px 0" };
const HEADER: CSSProperties = { fontSize: 12, color: "var(--is-muted)", letterSpacing: "0.08em", marginBottom: 4 };
const ROW: CSSProperties = { display: "flex", gap: 8 };
const NOTE: CSSProperties = { color: "var(--is-muted)", fontSize: 12, marginTop: 6 };
// --- Component ---
export function PatchController({ hasPatch, isPatchApplied, onApplyPatch, onRollback }: Props) {
  const canApply    = hasPatch && !isPatchApplied;
  const canRollback = isPatchApplied;
  return (
    <div style={CARD}>
      <div className="is-label" style={HEADER}>Patch Controller</div>
      <div style={ROW}>
        <PushButton kind="patch" label="Apply Patch" disabled={!canApply} onClick={onApplyPatch} />
        <PushButton kind="rollback" label="Rollback" disabled={!canRollback} onClick={onRollback} />
      </div>
      {!hasPatch && <div className="is-mono" style={NOTE}>No patch available yet.</div>}
    </div>
  );
}
