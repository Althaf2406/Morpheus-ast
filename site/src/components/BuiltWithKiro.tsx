const REPO_URL = "https://github.com/Althaf2406/Morpheus-ast";
const KIRO_USAGE_URL = `${REPO_URL}/blob/main/docs/KIRO_USAGE.md`;

export interface Feature {
  readonly name: string;
  readonly fact: string;
  readonly command: string;
}

const TEST_FILES = "find . -name node_modules -prune -o -name dist -prune -o -type f ( -name '*.test.ts' -o -name '*.test.tsx' ) -print";
const PBT_FILES = "grep -rl --include='*.test.ts' --include='*.test.tsx' --exclude-dir=node_modules --exclude-dir=dist fast-check .";

export const FEATURES: readonly Feature[] = [
  { name: "Specs", fact: "18 specs", command: "find .kiro/specs -maxdepth 1 -mindepth 1 -type d | wc -l" },
  { name: "Steering", fact: "7 steering files", command: "ls .kiro/steering | wc -l" },
  { name: "Hooks", fact: "3 agent hooks", command: "ls .kiro/hooks | wc -l" },
  { name: "Tests", fact: "296 test files", command: `${TEST_FILES} | wc -l` },
  { name: "Property-based tests", fact: "185 test files use fast-check", command: `${PBT_FILES} | wc -l` },
];

export function BuiltWithKiro() {
  return (
    <section className="section built-with-kiro" aria-labelledby="built-with-kiro-title">
      <p className="eyebrow">The process</p>
      <h2 id="built-with-kiro-title" className="section-title">
        Built with Kiro
      </h2>
      <ul className="built-with-kiro-list">
        {FEATURES.map((feature) => (
          <li key={feature.name} className="built-with-kiro-item">
            <h3 className="built-with-kiro-name">{feature.name}</h3>
            <p className="built-with-kiro-fact">{feature.fact}</p>
            <code className="built-with-kiro-command">{feature.command}</code>
          </li>
        ))}
      </ul>
      <p className="built-with-kiro-links">
        <a className="kiro-btn kiro-btn--primary" href={REPO_URL}>
          View on GitHub
        </a>
        <a className="kiro-btn" href={KIRO_USAGE_URL}>
          Read how we used Kiro
        </a>
      </p>
    </section>
  );
}
