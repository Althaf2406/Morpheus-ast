import { Component } from "react";
import type { ErrorInfo, ReactNode } from "react";

// --- Component ---
interface Props {
  readonly region: string;
  readonly onSceneError?: () => void;
  /** When set, the fallback also offers a way back to the sample repository. */
  readonly onBackToSample?: () => void;
  readonly children?: ReactNode;
}

interface State {
  readonly error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(error.message, info.componentStack);
    this.props.onSceneError?.();
  }

  private retry = (): void => {
    this.setState({ error: null });
  };

  private backToSample = (): void => {
    this.props.onBackToSample?.();
    this.setState({ error: null });
  };
  render(): ReactNode {
    if (this.state.error === null) return this.props.children;
    return (
      <div className="hud-panel" role="alert">
        <p>{this.props.region} failed to render.</p>
        <button type="button" onClick={this.retry}>
          Retry
        </button>
        {this.props.onBackToSample !== undefined && (
          <button type="button" onClick={this.backToSample}>
            Back to sample repository
          </button>
        )}
      </div>
    );
  }
}
