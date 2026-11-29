import { MONSTER_COLORS } from "../design/tokens.ts";
import type { DungeonEntity, EntityType } from "../adapter.ts";

export type Severity = DungeonEntity["severity"];

// --- Per-type visual configuration ---

export interface MonsterVisualConfig {
  /** Base tint (sRGB hex), fed to the uColor uniform. */
  readonly color: string;
  /** Type-wide glow strength, fed to uIntensity. */
  readonly intensity: number;
  /** Vertex displacement amplitude (unit-sphere space), fed to uDisplace. */
  readonly displace: number;
  /** Vertical float amplitude, fed to uBobAmp. */
  readonly bobAmp: number;
  readonly bobSpeed: number;
  /** Rate of the flicker / blink / rot pulse, fed to uFlicker. */
  readonly flicker: number;
  /** Icosahedron subdivision level. */
  readonly detail: number;
  readonly stretchY: number;
  /** Multiplier for shader and mesh-fill tuning; not applied to the placed radius. */
  readonly sizeScale: number;
  readonly transparent: boolean;
}

export const MONSTER_CONFIG: Record<EntityType, MonsterVisualConfig> = {
  POLTERGEIST_DEMON: {
    color: MONSTER_COLORS.POLTERGEIST_DEMON, intensity: 1.0, displace: 0.28, bobAmp: 0.1, bobSpeed: 2.2,
    flicker: 2.2, detail: 2, stretchY: 1.1, sizeScale: 1.0, transparent: false,
  },
  POLTERGEIST_DEMON_BOSS: {
    color: MONSTER_COLORS.POLTERGEIST_DEMON_BOSS, intensity: 1.8, displace: 0.36, bobAmp: 0.14, bobSpeed: 1.6,
    flicker: 3.4, detail: 3, stretchY: 1.2, sizeScale: 1.6, transparent: false,
  },
  ZOMBIE_VARIABLE: {
    color: MONSTER_COLORS.ZOMBIE_VARIABLE, intensity: 0.9, displace: 0.12, bobAmp: 0.12, bobSpeed: 0.9,
    flicker: 1.4, detail: 3, stretchY: 1.0, sizeScale: 0.95, transparent: false,
  },
  SHADOW_LINT_GHOST: {
    color: MONSTER_COLORS.SHADOW_LINT_GHOST, intensity: 1.0, displace: 0.1, bobAmp: 0.18, bobSpeed: 0.7,
    flicker: 3.0, detail: 3, stretchY: 1.35, sizeScale: 0.85, transparent: true,
  },
  MIMIC: {
    color: MONSTER_COLORS.MIMIC, intensity: 0.95, displace: 0.2, bobAmp: 0.08, bobSpeed: 1.2,
    flicker: 1.8, detail: 2, stretchY: 0.95, sizeScale: 0.95, transparent: false,
  },
  SILENT_WRAITH: {
    color: MONSTER_COLORS.SILENT_WRAITH, intensity: 0.9, displace: 0.1, bobAmp: 0.16, bobSpeed: 0.6,
    flicker: 2.4, detail: 3, stretchY: 1.3, sizeScale: 0.9, transparent: true,
  },
  HOISTED_REVENANT: {
    color: MONSTER_COLORS.HOISTED_REVENANT, intensity: 0.9, displace: 0.14, bobAmp: 0.12, bobSpeed: 0.8,
    flicker: 1.6, detail: 3, stretchY: 1.15, sizeScale: 0.95, transparent: false,
  },
};

// --- Severity scaling ---
export interface SeverityVisual {
  readonly intensity: number;
}

export const SEVERITY_VISUAL: Record<Severity, SeverityVisual> = {
  INFO:     { intensity: 0.6 },
  LOW:      { intensity: 0.75 },
  MEDIUM:   { intensity: 0.9 },
  HIGH:     { intensity: 1.1 },
  CRITICAL: { intensity: 1.4 },
};

/** Relative size multiplier applied inside the Scale_Function envelope. */
const SEVERITY_SCALE: Record<Severity, number> = {
  INFO: 0.8,
  LOW: 0.9,
  MEDIUM: 1.0,
  HIGH: 1.15,
  CRITICAL: 1.3,
};

export function severityScale(severity: Severity): number {
  return SEVERITY_SCALE[severity];
}

export const MAX_SEVERITY_INTENSITY: number = Math.max(
  ...Object.values(SEVERITY_VISUAL).map((visual) => visual.intensity)
);

/**
 * Scale from the unit icosahedron to the placed radius. Shrinks the mesh so that
 * displacement and float, at their maximum, still stay inside the envelope.
 */
export function meshFill(config: MonsterVisualConfig): number {
  const reach = 1 + config.displace * MAX_SEVERITY_INTENSITY + config.bobAmp;
  return 1 / (reach * Math.max(1, config.stretchY));
}
