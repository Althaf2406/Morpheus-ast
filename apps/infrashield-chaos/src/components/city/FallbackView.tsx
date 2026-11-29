import { useEffect } from "react";
import type { SecurityScanResult } from "../../../../../packages/morpheus-ast-core/src/contracts.js";
import "../../design/panel.css";
import { IdTag, formatIdTag } from "../../design/components/IdTag.tsx";
import { HubLink } from "../../tour/HubLink.tsx";
import { SwitchWorldLink } from "../../tour/SwitchWorldLink.tsx";
import { LoadControls } from "../load/LoadControls.tsx";
import * as S from "./fallbackStyles.ts";
import { NO_FINDINGS_TEXT, groupBySeverity, renderFindingRows } from "./findingRows.ts";
export const CLI_COMMAND = "pnpm morpheus scan owner/repo — see README";
/** Full copy-paste sequence: the CLI is not published to npm, so it is built from the repository. */
export const CLI_FULL_COMMAND = "git clone https://github.com/Althaf2406/Morpheus-ast && cd Morpheus-ast && pnpm install && pnpm run build:cli && pnpm morpheus scan owner/repo";
interface Props {
  readonly findings: readonly SecurityScanResult[];
  readonly unrestorable: boolean;
  readonly isLoaded: boolean;
  readonly onReload: () => void;
  readonly onOpenLoad: () => void;
  readonly onBackToSample: () => void;
  /** Called once after the first render so the scene-ready milestone is emitted. */
  readonly onSceneReady: () => void;
}
/** Full-screen 2D replacement for the 3D city, listing the real engine findings by severity. */
export function FallbackView(props: Props) {
  const { findings, unrestorable, isLoaded, onReload, onOpenLoad, onBackToSample, onSceneReady } = props;
  useEffect(() => { onSceneReady(); }, [onSceneReady]);
  const groups = groupBySeverity(renderFindingRows(findings));
  const copy = (): void => { void navigator.clipboard.writeText(CLI_FULL_COMMAND); };
  return (
    <main aria-label="2D findings view" style={S.ROOT}>
      <section className="is-panel" style={S.CARD}>
        <IdTag text={formatIdTag(1, "3D view unavailable")} />
        <div style={S.BODY}>
        <h1 style={S.TITLE}>3D view unavailable</h1>
        {unrestorable && (
          <div role="alert" style={S.BANNER}>The 3D view could not be restored. Reload to try again.</div>
        )}
        <p>This device or browser cannot draw the 3D city, so the analysis is shown as a list.</p>
        <div style={S.ACTIONS}>
          <button type="button" style={S.BUTTON} onClick={onReload}>Reload</button>
          <nav aria-label="World navigation" style={{ display: "flex", gap: 8 }}>
            <SwitchWorldLink />
            <HubLink />
          </nav>
        </div>
        <h2 style={S.GROUP_HEAD}>Findings ({findings.length})</h2>
        <div style={S.LIST_BOX}>
          {groups.length === 0 && <p>{NO_FINDINGS_TEXT}</p>}
          {groups.map((group) => (
            <ul key={group.severity} aria-label={`${group.severity} findings`} style={{ listStyle: "none", padding: 0, margin: 0 }}>
              {group.rows.map((row) => (
                <li key={row.key} style={S.ROW}>
                  <span style={S.badge(row.severity)}>{row.severity}</span>
                  <span>{row.rule}</span>
                  <span style={{ color: "var(--is-muted)" }}>{row.file}:{row.line}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
        <p>
          Run it locally: <code style={S.CODE}>{CLI_COMMAND}</code>{" "}
          <button type="button" style={S.BUTTON} onClick={copy}>Copy</button>
        </p>
        <LoadControls isLoaded={isLoaded} onOpen={onOpenLoad} onBack={onBackToSample} inline />
        </div>
      </section>
    </main>
  );
}
