import { HubIcon } from "./icons";
import { HUB_URL_CONSTANT } from "./hubUrl";
import { withCurrentRepo } from "./repoParam";

/** Link back to the landing hub, carrying the current ?repo= if present. */
export function HubLink() {
  return (
    <a
      className="iw-icon-btn tour-link tour-link--hub"
      href={withCurrentRepo(HUB_URL_CONSTANT)}
      aria-label="Hub"
      data-tooltip="Hub"
    >
      <HubIcon />
    </a>
  );
}
