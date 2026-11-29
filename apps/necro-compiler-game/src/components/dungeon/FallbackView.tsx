import "./fallback.css";
import { useEffect } from "react";
import type { SecurityScanResult } from "../../../../../packages/morpheus-ast-core/src/contracts.js";
import { tokensStyle } from "../../design/tokens.ts";
import { RepoControls } from "../../hud/load/RepoControls.tsx";
import { HubLink } from "../../tour/HubLink.tsx";
import { SwitchWorldLink } from "../../tour/SwitchWorldLink.tsx";
import { NO_FINDINGS_TEXT, groupBySeverity, renderFindingRows } from "./findingRows.ts";
// --- Constants ---
export const CLI_COMMAND = "pnpm morpheus scan owner/repo — see README";
/** Full copy-paste sequence: the CLI is not published to npm, so it is built from the repository. */
export const CLI_FULL_COMMAND = "git clone https://github.com/Althaf2406/Morpheus-ast && cd Morpheus-ast && pnpm install && pnpm run build:cli && pnpm morpheus scan owner/repo";
// --- Component ---
interface Props {
  readonly findings: readonly SecurityScanResult[];
  readonly unrestorable: boolean;
  readonly loaded: boolean;
  readonly onReload: () => void;
  readonly onOpenLoad: () => void;
  readonly onBackToSample: () => void;
  /** Called once after the first render so the scene-ready milestone is emitted. */
  readonly onSceneReady: () => void;
}
/** Full-screen 2D replacement for the dungeon, listing the real engine findings by severity. */
export function FallbackView(props: Props) {
  const { findings, unrestorable, loaded, onReload, onOpenLoad, onBackToSample, onSceneReady } = props;
  useEffect(() => { onSceneReady(); }, [onSceneReady]);
  const groups = groupBySeverity(renderFindingRows(findings));
  const copy = (): void => { void navigator.clipboard.writeText(CLI_FULL_COMMAND); };
  return (
    <main aria-label="2D findings view" className="fb-root" style={tokensStyle}>
      <section className="iw-panel fb-card">
        <h1 className="fb-title">The crypt cannot be rendered on this device</h1>
        {unrestorable && (
          <div role="alert" className="fb-banner">The 3D view could not be restored. Reload to try again.</div>
        )}
        <p>This browser cannot draw the 3D dungeon, so what the compiler found is listed here instead.</p>
        <div className="fb-actions">
          <button type="button" className="iw-btn-primary" onClick={onReload}>Reload</button>
          <nav aria-label="World navigation">
            <SwitchWorldLink />
            <HubLink />
          </nav>
        </div>
        <h2 className="fb-heading">Findings ({findings.length})</h2>
        <div className="fb-list-box">
          {groups.length === 0 && <p>{NO_FINDINGS_TEXT}</p>}
          {groups.map((group) => (
            <ul key={group.severity} aria-label={`${group.severity} findings`} className="fb-list">
              {group.rows.map((row) => (
                <li key={row.key} className="fb-row">
                  <span className={`fb-badge fb-sev-${row.severity}`}>{row.severity}</span>
                  <span>{row.rule}</span>
                  <span className="fb-where">{row.file}:{row.line}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
        <p>
          Run it locally: <code className="fb-code">{CLI_COMMAND}</code>{" "}
          <button type="button" className="iw-btn-secondary" onClick={copy}>Copy</button>
        </p>
        <RepoControls inline loaded={loaded} onOpenLoad={onOpenLoad} onBackToSample={onBackToSample} />
      </section>
    </main>
  );
}
