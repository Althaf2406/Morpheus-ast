import { useState, type FocusEvent, type ReactElement } from "react";
import { Hairline } from "./Hairline";
import { INFRA_URL, NECRO_URL, WorldCard } from "./WorldCard";
import "./hero.css";

export interface HalfSpec {
  readonly id: "serious" | "gothic";
  readonly name: string;
  readonly tagline: string;
  readonly href: string;
  readonly previewSrc: string;
  readonly previewAlt: string;
  readonly previewWidth: number;
  readonly previewHeight: number;
}

export const HALVES: readonly HalfSpec[] = [
  {
    id: "serious",
    name: "InfraShield 3D",
    tagline: "Inject a fault. Watch the blast radius. Patch and roll back byte-exact.",
    href: INFRA_URL,
    previewSrc: "/previews/infrashield-preview.webp",
    previewAlt: "InfraShield 3D: a 3D city of cloud resources with a fault's blast radius highlighted.",
    previewWidth: 1440,
    previewHeight: 900,
  },
  {
    id: "gothic",
    name: "NECRO-COMPILER",
    tagline: "Every monster is a real code smell. Every spell is a real refactor.",
    href: NECRO_URL,
    previewSrc: "/previews/necro-preview.webp",
    previewAlt: "NECRO-COMPILER: a first-person gothic dungeon corridor with a monster ahead.",
    previewWidth: 1440,
    previewHeight: 900,
  },
];

type HalfId = HalfSpec["id"];

export function Hero(): ReactElement {
  const [hovered, setHovered] = useState<HalfId | null>(null);
  const [focused, setFocused] = useState<HalfId | null>(null);
  const expanded: HalfId | null = hovered ?? focused;

  const onBlur = (event: FocusEvent<HTMLElement>): void => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(null);
  };

  return (
    <header className="hero">
      <p className="eyebrow">
        <span className="hero-brand">morpheus-ast</span> · Kiroween 2026 · Skeleton Crew
      </p>
      <h1 className="hero-title">
        <span className="hero-bone">One skeleton.</span>{" "}
        <span className="hero-split">Two worlds.</span>
      </h1>
      <p className="hero-subtitle">One headless code-analysis engine powers both apps.</p>
      <div className="hero-halves" data-expanded={expanded ?? "none"}>
        {HALVES.map((half) => (
          <article
            key={half.id}
            className={`hero-half hero-half--${half.id}`}
            data-expanded={expanded === half.id}
            onPointerEnter={() => setHovered(half.id)}
            onPointerLeave={() => setHovered(null)}
            onFocus={() => setFocused(half.id)}
            onBlur={onBlur}
          >
            <WorldCard {...half} variant={half.id === "gothic" ? "necro" : "infra"} />
          </article>
        ))}
        <div className="hero-hairline">
          <Hairline />
        </div>
      </div>
    </header>
  );
}
