import "./anatomy.css";

export interface AnatomyNode {
  readonly id: string;
  readonly label: string;
  readonly x: number;
  readonly y: number;
}

// Labels are repository paths, verified to exist with `ls <path>`.
export const ENGINE_NODE: AnatomyNode = {
  id: "engine",
  label: "packages/morpheus-ast-core/src/index.ts",
  x: 170,
  y: 150,
};

export const CONSUMER_NODES: readonly AnatomyNode[] = [
  { id: "infrashield", label: "apps/infrashield-chaos/src/adapter.ts", x: 170, y: 50 },
  { id: "necro", label: "apps/necro-compiler-game/src/adapter.ts", x: 170, y: 250 },
];

export const ANATOMY_NODES: readonly AnatomyNode[] = [ENGINE_NODE, ...CONSUMER_NODES];

const NODE_WIDTH = 320;
const NODE_HEIGHT = 44;

function nodeRole(node: AnatomyNode): string {
  return node.id === ENGINE_NODE.id ? "engine" : "consumer";
}

export function Anatomy() {
  return (
    <section className="section anatomy" aria-labelledby="anatomy-title">
      <p className="eyebrow">The anatomy</p>
      <h2 id="anatomy-title" className="section-title">
        One engine, two consumers
      </h2>
      <svg
        className="anatomy-diagram"
        viewBox="0 0 340 300"
        role="img"
        aria-labelledby="anatomy-svg-title anatomy-svg-desc"
      >
        <title id="anatomy-svg-title">Engine and application anatomy</title>
        <desc id="anatomy-svg-desc">
          The AST engine sits in the middle. The cloud resilience application above it and the
          dungeon game below it each connect to the engine through their own adapter file.
        </desc>
        {CONSUMER_NODES.map((node) => (
          <line
            key={node.id}
            className="anatomy-edge"
            x1={ENGINE_NODE.x}
            y1={ENGINE_NODE.y}
            x2={node.x}
            y2={node.y}
          />
        ))}
        {ANATOMY_NODES.map((node) => (
          <g
            key={node.id}
            className={`anatomy-node anatomy-node--${node.id}`}
            data-node={nodeRole(node)}
          >
            <rect
              x={node.x - NODE_WIDTH / 2}
              y={node.y - NODE_HEIGHT / 2}
              width={NODE_WIDTH}
              height={NODE_HEIGHT}
              rx={2}
            />
            <text x={node.x} y={node.y} textAnchor="middle" dominantBaseline="central">
              {node.label}
            </text>
          </g>
        ))}
      </svg>
    </section>
  );
}
