import type { CSSProperties } from "react";
import type { TallyModel } from "./tallyCounters.ts";
import "./titlePlaque.css";
interface Props {
  readonly tally: TallyModel;
  /** Monsters not yet purified, and all monsters of the dungeon. */
  readonly remaining: number;
  readonly total: number;
  readonly title?: string;
  /** Cast_VFX tally flash cue. */
  readonly flash?: boolean;
}
/** Chip order and labels follow the Room_Tint_Map tie order; unknown categories sort last. */
const CHIP_LABEL: Readonly<Record<string, string>> = {
  uncaught: "Uncaught",
  "unused-var": "Unused var",
  "loose-eq": "Loose eq",
  "empty-catch": "Empty catch",
  var: "Var",
};
const CHIP_ORDER = Object.keys(CHIP_LABEL);
const rank = (category: string): number => {
  const at = CHIP_ORDER.indexOf(category);
  return at === -1 ? CHIP_ORDER.length : at;
};
const chipStyle = (category: string): CSSProperties =>
  ({ "--iw-chip-tint": `var(--iw-tint-${category}, var(--iw-iron-edge))` }) as CSSProperties;
/** Top-left iw-panel: title, the monsters-remaining headline, purified count, and per-type chips. */
export function TitlePlaque({ tally, remaining, total, title = "NECRO-COMPILER", flash = false }: Props) {
  const chips = [...tally.categories].sort((a, b) => rank(a.category) - rank(b.category));
  return (
    <header className={flash ? "iw-panel iw-title-plaque iw-title-plaque--flash" : "iw-panel iw-title-plaque"}>
      <h1 className="iw-title iw-size-18 iw-title-plaque__title">{title}</h1>
      <div role="status" aria-label="Progress" className="iw-title-plaque__progress">
        <p className="iw-title iw-size-24 iw-title-plaque__headline" data-testid="tally-remaining">
          {`Monsters ${remaining} / ${total}`}
        </p>
        <p className="iw-title iw-size-18 iw-title-plaque__purified">
          Purified <span data-testid="tally-purified">{tally.purified}</span>
        </p>
      </div>
      <ul className="iw-title-plaque__chips iw-size-12" aria-label="Remaining by type">
        {chips.map(({ category, count }) => (
          <li key={category} className="iw-tally-chip" data-category={category} style={chipStyle(category)}>
            <span>{CHIP_LABEL[category] ?? category}</span> <strong>{count}</strong>
          </li>
        ))}
      </ul>
    </header>
  );
}
