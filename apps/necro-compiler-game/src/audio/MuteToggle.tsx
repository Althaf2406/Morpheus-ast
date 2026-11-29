import "../tour/tour.css";
import { SoundOffIcon, SoundOnIcon } from "../tour/icons";
import { useMuteControls } from "./useAudioEngine";

/** Mute button: an engraved iron icon button, like the tour "?" button. */
export function MuteToggle() {
  const { muted, toggleMute } = useMuteControls();
  return (
    <button
      type="button"
      className="iw-icon-btn tour-replay"
      aria-pressed={muted}
      aria-label={muted ? "Unmute sound" : "Mute sound"}
      data-tooltip={muted ? "Unmute sound" : "Mute sound"}
      onClick={toggleMute}
    >
      {muted ? <SoundOffIcon /> : <SoundOnIcon />}
    </button>
  );
}
