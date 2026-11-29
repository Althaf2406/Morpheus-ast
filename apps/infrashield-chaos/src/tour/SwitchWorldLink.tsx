import type { CSSProperties } from "react";
import { FONT_LABEL } from "../design/fonts.ts";

// --- Constants ---
const NECRO_URL = "https://necro-compiler.vercel.app";

const LINK: CSSProperties = {
  boxSizing: "border-box", display: "inline-flex", alignItems: "center", minWidth: 44, minHeight: 44,
  padding: "0 16px", fontFamily: FONT_LABEL, fontWeight: 700, fontSize: 16, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--is-label)", background: "var(--is-board)",
  border: "1px solid var(--is-rail)", borderRadius: 0, textDecoration: "none",
};

/** Base URL with the current ?repo= value carried over when present. */
function withRepo(base: string): string {
  const repo = new URLSearchParams(window.location.search).get("repo");
  if (repo === null || repo === "") return base;
  const url = new URL(base);
  url.searchParams.set("repo", repo);
  return url.toString();
}

// --- Component ---
/** Link to the Necro world, preserving the loaded repository reference. */
export function SwitchWorldLink() {
  return <a href={withRepo(NECRO_URL)} className="chrome-link chrome-switch" style={LINK}>Switch world</a>;
}
