import { CLI_COMMAND } from "../components/dungeon/FallbackView.tsx";

interface Props {
  readonly message: string;
  readonly onRetry: () => void;
}

export function ErrorPanel({ message, onRetry }: Props) {
  return (
    <div className="hud-panel" role="alert">
      <p>The dungeon could not be summoned: {message}</p>
      <p>Run without a browser: <code>{CLI_COMMAND}</code></p>
      <button type="button" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}
