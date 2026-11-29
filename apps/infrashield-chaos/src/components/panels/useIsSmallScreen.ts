import { useEffect, useState } from "react";
import { SMALL_SCREEN_MAX_PX, isSmallScreen } from "./bottomSheetState.ts";

const QUERY = `(max-width: ${SMALL_SCREEN_MAX_PX - 1}px)`;

function read(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia !== "function") return isSmallScreen(window.innerWidth);
  return window.matchMedia(QUERY).matches;
}

/** Tracks the 768px threshold live, so resizing across it needs no reload. */
export function useIsSmallScreen(): boolean {
  const [small, setSmall] = useState<boolean>(read);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return undefined;
    const list = window.matchMedia(QUERY);
    if (typeof list.addEventListener !== "function") return undefined;
    const onChange = (): void => setSmall(list.matches);
    onChange();
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  }, []);
  return small;
}
