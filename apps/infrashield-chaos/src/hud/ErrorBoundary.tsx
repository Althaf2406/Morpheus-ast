import { Component } from "react";
import type { CSSProperties, ErrorInfo, ReactNode } from "react";
import { FONT_LABEL, FONT_MONO } from "../design/fonts.ts";
import "../design/controls.css";

// --- Styles ---
const PANEL: CSSProperties = {
  padding:      "12px 16px",
  margin:       8,
  background:   "var(--is-board)",
  border:       "1px solid var(--is-rail)",
  borderLeft:   "6px solid var(--is-danger)",
  borderRadius: 0,
  color:        "var(--is-label)",
  fontFamily:   FONT_MONO,
  fontSize:     14,
};

const RETRY_BTN: CSSProperties = {
  marginTop:    8,
  boxSizing:    "border-box",
  minWidth:     44,
  minHeight:    44,
  padding:      "0 16px",
  fontFamily:   FONT_LABEL,
  fontSize:     16,
  fontWeight:   700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color:        "var(--is-caution)",
  background:   "var(--is-board)",
  border:       "1px solid var(--is-caution)",
  borderRadius: 0,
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
        <button type="button" className="is-control" style={RETRY_BTN} onClick={this.retry}>
          Retry
        </button>
        {this.props.onBackToSample !== undefined && (
          <button type="button" className="is-control" style={{ ...RETRY_BTN, marginLeft: 8 }} onClick={this.backToSample}>
            Back to sample repository
          </button>
        )}
      </div>
    );
  }
}
