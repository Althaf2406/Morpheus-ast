import type { ReactElement } from "react";
import { SpecimenDiagram } from "./SpecimenDiagram";
import "./hero.css";

export const TRY_CODE_TARGET = "#try-code";

export function Hero(): ReactElement {
  return (
    <header className="hero">
      <p className="eyebrow">
        <span className="hero-brand">morpheus-ast</span> · Kiroween 2026 · Skeleton Crew
      </p>
      <h1 className="hero-title">One bug, three bodies</h1>
      <p className="hero-headline">Find it. Measure it. Fix it. Undo it.</p>
      <p className="hero-subtitle">
        MORPHEUS-AST is a headless TypeScript engine that finds defects, computes their blast
        radius, and repairs them with surgical edits you can undo byte for byte. We gave it three
        bodies to prove it.
      </p>
      <div className="hero-ctas">
        <a className="hero-cta hero-cta--primary" href={TRY_CODE_TARGET}>
          Try it on your own code
        </a>
        <a className="hero-cta hero-cta--secondary" href="#demo">
          Watch the demo
        </a>
      </div>
      <SpecimenDiagram />
    </header>
  );
}
