import { SwitchIcon } from "./icons";
import { withCurrentRepo } from "./repoParam";

export const INFRA_APP_URL = "https://infrashield-3d.vercel.app";

/** Link to the sibling city world, carrying the current ?repo= if present. */
export function SwitchWorldLink() {
  return (
    <a
      className="iw-icon-btn tour-link tour-link--switch"
      href={withCurrentRepo(INFRA_APP_URL)}
      aria-label="Switch world"
      data-tooltip="Switch world"
    >
      <SwitchIcon />
    </a>
  );
}
