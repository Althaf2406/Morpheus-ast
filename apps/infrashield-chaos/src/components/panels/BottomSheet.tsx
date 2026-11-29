import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { PEEK_STATE, nextSheetState } from "./bottomSheetState.ts";
import type { SheetState } from "./bottomSheetState.ts";
import "../../design/controls.css";
import { Panel, formatIdTag } from "../../design/components/Panel.tsx";
import { FONT_LABEL, FONT_MONO } from "../../design/fonts.ts";

export interface SheetPanel {
  readonly id: string;
  readonly label: string;
  readonly content: ReactNode;
}

interface Props {
  readonly panels: readonly SheetPanel[];
}

// --- Styles ---
const SHEET: CSSProperties = {
  position: "fixed", left: 0, right: 0, bottom: 0, zIndex: 20,
  display: "flex", flexDirection: "column", background: "var(--is-board)",
  borderTop: "1px solid var(--is-rail)", borderRadius: 0, fontFamily: FONT_MONO,
};
// Engraved tab strip: night recess, rail dividers. The handle floats so the peek bar stays 44px.
const PEEK_BAR: CSSProperties = { position: "relative", display: "flex", background: "var(--is-night)" };
const HANDLE: CSSProperties = {
  position: "absolute", top: 3, left: "50%", width: 32, height: 4,
  transform: "translateX(-50%)", background: "var(--is-rail)", pointerEvents: "none",
};
const TAB_BASE: CSSProperties = {
  flex: 1, minHeight: 44, padding: "0 8px", borderRadius: 0, fontFamily: FONT_LABEL, fontWeight: 700,
  fontSize: 14, letterSpacing: "0.08em", textTransform: "uppercase",
  borderTop: "none", borderLeft: "none", borderRight: "1px solid var(--is-rail)",
};
function tabStyle(selected: boolean): CSSProperties {
  return {
    ...TAB_BASE,
    background: selected ? "var(--is-board)" : "var(--is-night)",
    color: selected ? "var(--is-caution)" : "var(--is-label)",
    borderBottom: selected ? "3px solid var(--is-caution)" : "3px solid transparent",
  };
}
const CONTENT: CSSProperties = { height: "50vh", overflowY: "auto" };

// --- Component ---
export function BottomSheet({ panels }: Props) {
  const [state, setState] = useState<SheetState>(PEEK_STATE);
  const active = state.kind === "expanded"
    ? panels.find((p) => p.id === state.activeTab)
    : undefined;
  const expanded = active !== undefined;
  // Floating controls anchor above the sheet through this variable (default: the peek bar, see touch.css).
  useEffect(() => {
    const root = document.documentElement.style;
    if (expanded) root.setProperty("--sheet-h", "calc(50vh + var(--sheet-peek))");
    return () => { root.removeProperty("--sheet-h"); };
  }, [expanded]);
  return (
    <div style={SHEET} data-testid="bottom-sheet">
      <div style={PEEK_BAR} role="tablist">
        <span style={HANDLE} aria-hidden="true" data-testid="sheet-handle" />
        {panels.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            className="is-control"
            style={tabStyle(active?.id === p.id)}
            aria-expanded={state.kind === "expanded" && state.activeTab === p.id}
            onClick={() => setState((s) => nextSheetState(s, p.id))}
          >
            {p.label}
          </button>
        ))}
      </div>
      {active !== undefined && (
        <div role="tabpanel" style={CONTENT}>
          <Panel idTag={formatIdTag(6, "rack")}>{active.content}</Panel>
        </div>
      )}
    </div>
  );
}
