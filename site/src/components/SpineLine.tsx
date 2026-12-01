import "./bodiesSection.css";

export interface SpineLineProps {
  /** Number of node dots along the line. */
  readonly nodes?: number;
}

/** Decorative vertical line with node dots that joins the Body_Videos. Hidden from assistive tech. */
export function SpineLine({ nodes = 3 }: SpineLineProps) {
  const count = Math.max(0, Math.floor(nodes));
  return (
    <div className="spine-line" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <span className="spine-node" key={i} />
      ))}
    </div>
  );
}
