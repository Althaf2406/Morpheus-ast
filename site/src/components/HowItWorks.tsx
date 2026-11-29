interface Step {
  readonly title: string;
  readonly text: string;
}

const STEPS: readonly Step[] = [
  { title: "Parse", text: "TypeScript Compiler API, in your browser." },
  { title: "Analyze", text: "Call graph, complexity, findings, blast radius." },
  { title: "Mutate", text: "Surgical splices with SHA-256 verified rollback." },
];

export function HowItWorks() {
  return (
    <section className="section how-it-works" aria-labelledby="how-it-works-title">
      <p className="eyebrow">The pipeline</p>
      <h2 id="how-it-works-title" className="section-title">
        How it works
      </h2>
      <ol className="how-it-works-steps">
        {STEPS.map((step) => (
          <li key={step.title} className="how-it-works-step">
            <h3 className="how-it-works-name">{step.title}</h3>
            <p className="how-it-works-text">{step.text}</p>
          </li>
        ))}
      </ol>
      <p className="how-it-works-note">
        Same engine, zero domain words in the core — enforced by a boundary linter.
      </p>
    </section>
  );
}
