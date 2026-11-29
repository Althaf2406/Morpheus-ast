import "./tour.css";

interface Props {
  readonly onClick: () => void;
}

/** "?" button that restarts the tour. */
export function ReplayButton({ onClick }: Props) {
  return (
    <button
      type="button"
      className="iw-icon-btn tour-replay"
      aria-label="Replay tour"
      data-tooltip="Replay tour"
      onClick={onClick}
    >
      ?
    </button>
  );
}
