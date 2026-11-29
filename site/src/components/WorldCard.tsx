import type { ReactElement } from "react";
import "./worldCards.css";

export type WorldVariant = "necro" | "infra";

export interface WorldCardProps {
  variant: WorldVariant;
  name: string;
  tagline: string;
  href: string;
  previewSrc: string;
  previewAlt: string;
  previewWidth: number;
  previewHeight: number;
}

export const NECRO_URL = "https://necro-compiler.vercel.app";
export const INFRA_URL = "https://infrashield-3d.vercel.app";

// React 18 does not know `fetchPriority`; the lowercase attribute reaches the DOM.
const FETCH_PRIORITY_HIGH: Record<string, string> = { fetchpriority: "high" };

/** Inner content of one hero half: preview, name, tagline and enter link. */
export function WorldCard(props: WorldCardProps): ReactElement {
  const { variant, name, tagline, href } = props;
  return (
    <div className={`world-card world-card--${variant}`} data-variant={variant}>
      <img
        className="world-preview"
        src={props.previewSrc}
        alt={props.previewAlt}
        width={props.previewWidth}
        height={props.previewHeight}
        {...FETCH_PRIORITY_HIGH}
        decoding="async"
      />
      <h2 className="world-name">{name}</h2>
      <p className="world-tagline">{tagline}</p>
      <a className="world-enter" href={href} aria-label={`Enter ${name}`}>
        Enter
      </a>
    </div>
  );
}
