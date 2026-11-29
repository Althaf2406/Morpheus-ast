export const DEFAULT_WIDTH = 100;
/** Terminal width in columns; `columns` is `process.stdout.columns`, undefined when piped. */
export function terminalWidth(columns: number | undefined): number {
  return columns !== undefined && columns > 0 ? columns : DEFAULT_WIDTH;
}
/** Cuts text to `width` characters, ending in an ellipsis when something was removed. */
export function truncate(text: string, width: number): string {
  if (text.length <= width) return text;
  if (width <= 1) return "…".slice(0, Math.max(0, width));
  return `${text.slice(0, width - 1)}…`;
}
