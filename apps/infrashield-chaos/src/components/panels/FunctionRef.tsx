import type { CityNode } from "../../adapter.ts";
// --- Types ---
interface Props {
  readonly functionId: string;
  readonly nodesById: ReadonlyMap<string, CityNode>;
}
// --- Styles ---
const NAME: React.CSSProperties = { color: "var(--is-label)", wordBreak: "break-all" };
const FILE: React.CSSProperties = { color: "var(--is-muted)", fontSize: 11, wordBreak: "break-all" };
// --- Component ---
/** Function name with its file in a dimmer colour; falls back to the raw id for an unknown node. */
export function FunctionRef({ functionId, nodesById }: Props) {
  const node = nodesById.get(functionId);
  if (node === undefined) return <span style={NAME}>{functionId}</span>;
  return (
    <>
      <span style={NAME}>{node.name}</span>
      <span style={FILE}> {node.filePath}</span>
    </>
  );
}
