import "./vignette.css";

/** Dark edge falloff over the HUD and scene. Passes pointer events through. */
export function Vignette() {
  return <div className="iw-vignette" aria-hidden="true" data-testid="vignette" />;
}
