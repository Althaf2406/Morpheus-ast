import type { ReactNode } from "react";
import { BottomSheet } from "./BottomSheet.tsx";
import type { SheetPanel } from "./BottomSheet.tsx";
import { useIsSmallScreen } from "./useIsSmallScreen.ts";

interface Props {
  /** Same panel components, rendered in both layouts. */
  readonly panels: readonly SheetPanel[];
  /** Existing desktop placement of those panels, used at >= 768px. */
  readonly desktop: ReactNode;
}

export function PanelLayout({ panels, desktop }: Props) {
  const small = useIsSmallScreen();
  return small ? <BottomSheet panels={panels} /> : <>{desktop}</>;
}
