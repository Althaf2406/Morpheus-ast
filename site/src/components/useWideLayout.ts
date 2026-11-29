import { useEffect, useState } from "react";
const WIDE_QUERY = "(min-width: 900px)";
function canMatch(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function";
}
/** True when the viewport is at least 900px wide. Defaults to true where matchMedia is missing. */
export function useWideLayout(): boolean {
  const [wide, setWide] = useState<boolean>(() => (canMatch() ? window.matchMedia(WIDE_QUERY).matches : true));
  useEffect(() => {
    if (!canMatch()) return undefined;
    const query = window.matchMedia(WIDE_QUERY);
    const update = (): void => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}
