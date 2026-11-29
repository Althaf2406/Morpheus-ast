import type { CSSProperties } from "react";
import { MuteToggle } from "../audio";
import { HubLink } from "./HubLink.tsx";
import { ReplayButton } from "./ReplayButton.tsx";
import { SwitchWorldLink } from "./SwitchWorldLink.tsx";
import { TourOverlay } from "./TourOverlay.tsx";
import type { UseTourResult } from "./useTour.ts";
// --- Styles ---
const LINKS: CSSProperties = {
  position: "absolute", bottom: "var(--links-bottom)", left: 16, display: "flex", gap: 8, zIndex: 5,
  width: "max-content", height: "max-content", padding: 0, background: "none", border: 0,
};
// --- Component ---
interface Props {
  readonly tour: UseTourResult;
  /** Below 768px the replay, mute and world links form one compact top-right cluster. */
  readonly small: boolean;
  readonly muted: boolean;
  readonly onToggleMute: () => void;
}
/** Tour overlay plus the world-switch and hub links. */
export function TourChrome({ tour, small, muted, onToggleMute }: Props) {
  return (
    <>
      {tour.state.visible && (
        <TourOverlay state={tour.state} onNext={tour.next} onBack={tour.back} onSkip={tour.skip} />
      )}
      <nav aria-label="World navigation" className={small ? "chrome-compact" : undefined} style={small ? undefined : LINKS}>
        {small && <ReplayButton onReplay={tour.replay} />}
        {small && <MuteToggle muted={muted} onToggle={onToggleMute} />}
        <SwitchWorldLink />
        <HubLink />
      </nav>
    </>
  );
}
