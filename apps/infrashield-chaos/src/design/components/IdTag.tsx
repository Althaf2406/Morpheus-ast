import type { JSX } from "react";

/** Pure: formats a panel ID tag as `PNL-NN // NAME`. */
export function formatIdTag(panelNumber: number, name: string): string {
  return `PNL-${String(panelNumber).padStart(2, "0")} // ${name.toUpperCase()}`;
}

export interface IdTagProps {
  /** Full tag text, e.g. the result of `formatIdTag(2, "fault console")`. */
  readonly text: string;
}

/** Engraved yellow-on-black ID strip rendered at the top of a Panel. */
export function IdTag({ text }: IdTagProps): JSX.Element {
  return (
    <div className="is-panel__id-tag is-mono" data-testid="id-tag">
      {text}
    </div>
  );
}
