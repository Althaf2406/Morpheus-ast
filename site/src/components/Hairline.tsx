import "./hairline.css";

interface HairlineNode {
  readonly id: string;
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
}

interface HairlineEdge {
  readonly id: string;
  readonly d: string;
}

/** A small AST drawn vertically: a root, two subtrees, and their leaves. */
const NODES: readonly HairlineNode[] = [
  { id: "root", cx: 20, cy: 20, r: 4 },
  { id: "branch", cx: 20, cy: 110, r: 4 },
  { id: "left", cx: 8, cy: 190, r: 3 },
  { id: "right", cx: 32, cy: 190, r: 3 },
  { id: "left-leaf-a", cx: 4, cy: 270, r: 2.5 },
  { id: "left-leaf-b", cx: 14, cy: 270, r: 2.5 },
  { id: "right-leaf-a", cx: 26, cy: 270, r: 2.5 },
  { id: "right-leaf-b", cx: 36, cy: 270, r: 2.5 },
];

const EDGES: readonly HairlineEdge[] = [
  { id: "root-branch", d: "M20 24 V106" },
  { id: "branch-left", d: "M20 114 C20 150 8 150 8 187" },
  { id: "branch-right", d: "M20 114 C20 150 32 150 32 187" },
  { id: "left-a", d: "M8 193 L4 267" },
  { id: "left-b", d: "M8 193 L14 267" },
  { id: "right-a", d: "M32 193 L26 267" },
  { id: "right-b", d: "M32 193 L36 267" },
];

export function Hairline() {
  return (
    <svg
      className="hairline"
      width="40"
      height="290"
      viewBox="0 0 40 290"
      aria-hidden="true"
      focusable="false"
      preserveAspectRatio="xMidYMid meet"
    >
      <g className="hairline-edges" fill="none">
        {EDGES.map((edge) => (
          <path key={edge.id} d={edge.d} />
        ))}
      </g>
      <g className="hairline-nodes">
        {NODES.map((node) => (
          <circle key={node.id} cx={node.cx} cy={node.cy} r={node.r} />
        ))}
      </g>
    </svg>
  );
}
