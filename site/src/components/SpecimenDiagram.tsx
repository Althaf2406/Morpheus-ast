import { useEffect, useReducer } from "react";
import "./specimenDiagram.css";
import "./specimenChips.css";
import "./specimenFlow.css";
import { sequenceReducer, type SpecimenStep } from "./sequenceReducer";
import {
  BODY_CHIPS,
  ENGINE_STAGES,
  OUTCOME,
  SPECIMEN_BUG,
  SPECIMEN_TEXT_ALTERNATIVE,
} from "./specimenData";

/** Three advances of STEP_MS each reach the final step at about 3.9s. */
const STEP_MS = 1300;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Read once at mount: the lazy initializer yields the final step on first paint. */
function initialStep(): SpecimenStep {
  return prefersReducedMotion() ? sequenceReducer(0, { type: "reduced-motion" }) : 0;
}

function CodePanel() {
  return (
    <div className="specimen-panel specimen-code" data-part="code">
      <p className="specimen-label">{SPECIMEN_BUG.fileLabel}</p>
      <pre
        className="specimen-pre"
        tabIndex={0}
        role="region"
        aria-label={`Source of ${SPECIMEN_BUG.functionName}`}
      >
        {SPECIMEN_BUG.codeLines.map((line) => (
          <span
            key={line.lineNumber}
            className={line.risky ? "specimen-line specimen-line--risky" : "specimen-line"}
          >
            <span className="specimen-gutter" aria-hidden="true">
              {line.lineNumber}
            </span>
            <span className="specimen-code-text">{line.text}</span>
          </span>
        ))}
      </pre>
      <p className="specimen-finding">{SPECIMEN_BUG.findingLabel}</p>
    </div>
  );
}

function EngineNode({ step }: { readonly step: SpecimenStep }) {
  return (
    <div className="specimen-panel specimen-engine" data-part="engine">
      <p className="specimen-label specimen-engine-title">MORPHEUS-AST core</p>
      <ol className="specimen-stages">
        {ENGINE_STAGES.map((stage, index) => (
          <li key={stage} className="specimen-stage" data-lit={step >= index}>
            {stage}
          </li>
        ))}
      </ol>
    </div>
  );
}

function BodyChips() {
  return (
    <ul className="specimen-chips" data-part="chips">
      {BODY_CHIPS.map((chip) => (
        <li key={chip.kind}>
          <a
            className={`specimen-chip specimen-chip--${chip.kind}`}
            href={chip.href}
            aria-label={`${chip.ariaLabel}: ${chip.label}`}
          >
            {chip.label}
          </a>
        </li>
      ))}
    </ul>
  );
}

function OutcomeStrip() {
  return (
    <div className="specimen-panel specimen-outcome" data-part="outcome">
      <pre className="specimen-pre" tabIndex={0} role="region" aria-label="try/catch diff">
        {OUTCOME.diffLines.map((line) => (
          <span
            key={`${line.kind}-${line.text}`}
            className={line.kind === "add" ? "specimen-diff-add" : "specimen-diff-note"}
          >
            {`${line.kind === "add" ? "+" : " "} ${line.text}\n`}
          </span>
        ))}
      </pre>
      <p className="specimen-badge" data-part="badge">
        {OUTCOME.rollbackBadge}
      </p>
    </div>
  );
}

export function SpecimenDiagram() {
  const [step, dispatch] = useReducer(sequenceReducer, undefined, initialStep);

  useEffect(() => {
    if (step === 3) return undefined;
    const id = window.setTimeout(() => dispatch({ type: "advance" }), STEP_MS);
    return () => window.clearTimeout(id);
  }, [step]);

  return (
    <figure className="specimen" data-step={step} aria-label="Specimen diagram">
      <figcaption className="specimen-sr">{SPECIMEN_TEXT_ALTERNATIVE}</figcaption>
      <CodePanel />
      <span className="specimen-link specimen-link--code" aria-hidden="true" />
      <EngineNode step={step} />
      <div className="specimen-fan" aria-hidden="true">
        <span className="specimen-fan-arm" />
        <span className="specimen-fan-arm" />
        <span className="specimen-fan-arm" />
      </div>
      <BodyChips />
      <span className="specimen-link specimen-link--join" aria-hidden="true" />
      <OutcomeStrip />
    </figure>
  );
}
