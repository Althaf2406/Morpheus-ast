interface Props {
  /** True while a user-loaded repository is active. */
  readonly loaded: boolean;
  readonly onOpenLoad: () => void;
  readonly onBackToSample: () => void;
  /** Flow in the parent instead of floating over the scene (used by the 2D fallback). */
  readonly inline?: boolean;
}
/** Top bar next to the title: open the load dialog, and leave a loaded repository. */
export function RepoControls({ loaded, onOpenLoad, onBackToSample, inline = false }: Props) {
  return (
    <div className={inline ? "fb-repo" : "hud-panel hud-repo-controls"} data-tour="load-controls">
      <button type="button" className="hud-button hud-button--cast" onClick={onOpenLoad}>
        Load your code
      </button>
      {loaded && (
        <button type="button" className="hud-button hud-button--undo" onClick={onBackToSample}>
          Back to sample repository
        </button>
      )}
    </div>
  );
}
