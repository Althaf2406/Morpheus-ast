import { useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { PALETTE } from "../../design/tokens.ts";
import { PEEK_STATE, nextSheetState } from "./bottomSheetState.ts";
import type { SheetState } from "./bottomSheetState.ts";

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
  display: "flex", flexDirection: "column", background: PALETTE.crypt,
  borderTop: `1px solid ${PALETTE.ironEdge}`, fontFamily: "monospace",
};
const PEEK_BAR: CSSProperties = { display: "flex" };
const TAB: CSSProperties = {
  flex: 1, minHeight: 44, background: "transparent", color: PALETTE.bone,
  border: "none", borderRight: `1px solid ${PALETTE.ironEdge}`, font: "inherit", cursor: "pointer",
};
const CONTENT: CSSProperties = { height: "50vh", overflowY: "auto", padding: 8 };

// --- Component ---
export function BottomSheet({ panels }: Props) {
  const [state, setState] = useState<SheetState>(PEEK_STATE);
  const active = state.kind === "expanded"
    ? panels.find((p) => p.id === state.activeTab)
    : undefined;
  const expanded = active !== undefined;
  // Floating controls anchor above the sheet through this variable (default: the peek bar, see sheet.css).
  useEffect(() => {
    const root = document.documentElement.style;
    if (expanded) root.setProperty("--sheet-h", "calc(50vh + var(--sheet-peek))");
    return () => { root.removeProperty("--sheet-h"); };
  }, [expanded]);
  return (
    <div style={SHEET} data-testid="bottom-sheet">
      <div style={PEEK_BAR} role="tablist">
        {panels.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            style={TAB}
            aria-expanded={state.kind === "expanded" && state.activeTab === p.id}
            onClick={() => setState((s) => nextSheetState(s, p.id))}
          >
            {p.label}
          </button>
        ))}
      </div>
      {active !== undefined && (
        <div role="tabpanel" style={CONTENT}>{active.content}</div>
      )}
    </div>
  );
}
