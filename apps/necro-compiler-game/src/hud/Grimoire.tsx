import type { EntityTarget } from "../spells/entityIndex.ts";
import type { GrimoireEntry } from "../spells/spellState.ts";
import { SPELL_NAME } from "./spellNames.ts";
import "./grimoire.css";

interface Props {
  readonly history: readonly GrimoireEntry[];
  /** Cast time (epoch ms) per entry id, recorded by the view. */
  readonly timestamps?: ReadonlyMap<number, number>;
  /** Monster and room per entry id, used to name the spell and its target. */
  readonly targets?: ReadonlyMap<number, EntityTarget>;
}

const VISIBLE_ENTRIES = 6;
function GrimoireTime({ stamp }: { readonly stamp: number | undefined }) {
  if (stamp === undefined) return null;
  const at = new Date(stamp);
  return (
    <time className="iw-grimoire__meta" dateTime={at.toISOString()}>
      {at.toLocaleTimeString([], { hour12: false })}
    </time>
  );
}

/** Session spell history, newest first. Undone entries stay listed, struck through. */
export function Grimoire({ history, timestamps, targets }: Props) {
  const recent = history.slice(-VISIBLE_ENTRIES).reverse();
  return (
    <aside className="iw-panel iw-grimoire hud-grimoire" aria-label="Grimoire, spell history">
      <h2 className="iw-title iw-grimoire__title">Grimoire</h2>
      {recent.length === 0 ? (
        <p className="iw-grimoire__empty">No spells cast yet.</p>
      ) : (
        <ol className="iw-grimoire__list" aria-live="polite">
          {recent.map((entry) => {
            const target = targets?.get(entry.id);
            return (
              <li
                key={entry.id}
                className={entry.undone ? "iw-grimoire__entry iw-grimoire__entry--undone" : "iw-grimoire__entry"}
                data-undone={entry.undone}
              >
                <div className="iw-grimoire__head">
                  <span className="iw-grimoire__name">
                    {target === undefined ? entry.title : SPELL_NAME[target.entity.type]}
                  </span>
                  <GrimoireTime stamp={timestamps?.get(entry.id)} />
                </div>
                <span className="iw-grimoire__path">
                  {target !== undefined && `${target.room.functionName} · `}
                  {entry.filePath}
                </span>
                <span className="iw-grimoire__meta">
                  {entry.splicesApplied} {entry.splicesApplied === 1 ? "splice" : "splices"}
                  {entry.undone && <strong className="iw-grimoire__mark">Undone</strong>}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </aside>
  );
}
