import type { CSSProperties } from "react";
import { HUB_URL_CONSTANT } from "./hubUrl.ts";
import { FONT_LABEL } from "../design/fonts.ts";

// --- Styles ---
const LINK: CSSProperties = {
  boxSizing: "border-box", display: "inline-flex", alignItems: "center", minWidth: 44, minHeight: 44,
  padding: "0 16px", fontFamily: FONT_LABEL, fontWeight: 700, fontSize: 16, letterSpacing: "0.08em",
  textTransform: "uppercase", color: "var(--is-label)", background: "var(--is-board)",
  border: "1px solid var(--is-rail)", borderRadius: 0, textDecoration: "none",
};

/** Hub URL with the current ?repo= value carried over when present. */
function hubHref(): string {
  const repo = new URLSearchParams(window.location.search).get("repo");
  if (repo === null || repo === "") return HUB_URL_CONSTANT;
  const url = new URL(HUB_URL_CONSTANT);
  url.searchParams.set("repo", repo);
  return url.toString();
}

// --- Component ---
/** Link back to the landing hub. */
export function HubLink() {
  return <a href={hubHref()} className="chrome-link chrome-hub" style={LINK}>Hub</a>;
}
