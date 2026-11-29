import type { CSSProperties } from "react";

interface Props {
  readonly visible: boolean;
}

// Centered near the top; layout values read the design tokens only.
const PLAQUE_STYLE: CSSProperties = {
  position: "absolute",
  top: "var(--iw-space-32)",
  left: "50%",
  transform: "translateX(-50%)",
  padding: "var(--iw-space-16) var(--iw-space-32)",
  textAlign: "center",
  pointerEvents: "none",
  color: "var(--iw-ectoplasm)",
  zIndex: 10,
};

/** Presentational victory banner. Renders nothing unless `visible` is true. */
export function VictoryPlaque({ visible }: Props) {
  if (!visible) return null;
  return (
    <div className="iw-panel iw-panel--active hud-victory" role="status" style={PLAQUE_STYLE}>
      <h2 className="iw-title iw-size-24" style={{ margin: 0, color: "inherit" }}>
        CRYPT IS CLEANSED
      </h2>
    </div>
  );
}
