import { Component } from "react";
import type { CSSProperties, ErrorInfo, ReactNode } from "react";

// --- Styles ---
const PANEL: CSSProperties = {
  padding:      "12px 16px",
  margin:       8,
  background:   "#0d1117",
  border:       "1px solid #ff4444",
  borderRadius: 6,
  color:        "#e6edf3",
  fontFamily:   "monospace",
  fontSize:     "0.8rem",
};

const RETRY_BTN: CSSProperties = {
  marginTop:    8,
  padding:      "6px 14px",
  fontFamily:   "monospace",
  fontSize:     "0.75rem",
  color:        "#00e5ff",
  background:   "#0d2340",
  border:       "1px solid #00e5ff",
  borderRadius: 4,
  cursor:       "pointer",
};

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
      <div role="alert" style={PANEL}>
        <div>{this.props.region} failed to render.</div>
        <button type="button" style={RETRY_BTN} onClick={this.retry}>
          Retry
        </button>
        {this.props.onBackToSample !== undefined && (
          <button type="button" style={{ ...RETRY_BTN, marginLeft: 8 }} onClick={this.backToSample}>
            Back to sample repository
          </button>
        )}
      </div>
    );
  }
}
