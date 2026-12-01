import "./bodiesSection.css";

export interface PauseControlProps {
  /** Video name used in the accessible name, e.g. "Necro Compiler". */
  readonly name: string;
  /** True when the visitor has paused the video. */
  readonly paused: boolean;
  readonly onToggle: () => void;
  /** When true the control is not rendered at all, so it leaves the tab order. */
  readonly reducedMotion?: boolean;
}

/** Accessible name: states the action the button will perform and the video it acts on. */
export function pauseControlLabel(name: string, paused: boolean): string {
  return `${paused ? "Resume" : "Pause"} ${name} video`;
}

function Glyph({ paused }: { readonly paused: boolean }) {
  return (
    <svg className="pause-control-glyph" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {paused ? (
        <path d="M4 2 L14 8 L4 14 Z" fill="currentColor" />
      ) : (
        <path d="M3 2 H7 V14 H3 Z M9 2 H13 V14 H9 Z" fill="currentColor" />
      )}
    </svg>
  );
}

export function PauseControl({ name, paused, onToggle, reducedMotion = false }: PauseControlProps) {
  if (reducedMotion) return null;
  return (
    <button
      type="button"
      className="pause-control"
      aria-label={pauseControlLabel(name, paused)}
      onClick={onToggle}
    >
      <Glyph paused={paused} />
    </button>
  );
}
