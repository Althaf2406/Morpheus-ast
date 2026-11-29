/**
 * apps/necro-compiler-game/src/adapter/entities.ts
 *
 * Monsters of a room: one entity per finding, plus zombies for unused variables without a finding.
 */

import type {
  MorpheusASTEngine,
  FunctionNode,
  SecurityScanResult,
  FindingSeverity,
  FindingCategory,
} from "../../../../packages/morpheus-ast-core/src/contracts.js";
import { planSpell } from "./spellPlanning.js";
import type { EntityType, DungeonEntity } from "./types.js";
import type { FindingCategoryTag } from "../components/dungeon/roomTint.js";

export function buildEntities(
  engine: MorpheusASTEngine,
  analyzedSources: ReadonlyMap<string, string>,
  fn: FunctionNode,
  findings: SecurityScanResult[]
): DungeonEntity[] {
  const entities: DungeonEntity[] = [];
  const covered = new Set<string>();

  for (const finding of findings) {
    if (finding.category === "UNUSED_VARIABLE") {
      const name = unusedVariableName(analyzedSources, finding, fn);
      if (name !== null) covered.add(name);
    }
    entities.push({
      entityId: `entity-${finding.findingId}`,
      findingId: finding.findingId,
      type: findingToEntityType(finding.severity, finding.category),
      severity: finding.severity,
      title: finding.title,
      description: finding.description,
      suggestedSpell: planSpell(engine, analyzedSources, finding),
      categoryTag: findingCategoryTag(finding.category),
    });
  }

  // Unused variables without a matching finding become zombie entities
  for (const varName of fn.unusedVariables) {
    if (covered.has(varName)) continue;
    const title = `Unused variable: ${varName}`;
    const description = `Variable "${varName}" is declared but never used.`;
    const synthetic: SecurityScanResult = {
      findingId: `zombie-${fn.id}-${varName}`,
      severity: "LOW",
      category: "UNUSED_VARIABLE",
      title,
      description,
      filePath: fn.filePath,
      range: fn.range,
      functionId: fn.id,
      sourceScanner: "INTERNAL",
      cweId: null,
      cvssScore: null,
    };
    entities.push({
      entityId: `zombie-${fn.id}-${varName}`,
      findingId: fn.id,
      type: "ZOMBIE_VARIABLE",
      severity: "LOW",
      title,
      description,
      suggestedSpell: planSpell(engine, analyzedSources, synthetic),
      categoryTag: "unused-var",
    });
  }

  return entities;
}

/**
 * Variable name an UNUSED_VARIABLE finding refers to: the identifier text at its range,
 * or (engine findings span the whole function) the name carried in its title.
 */
function unusedVariableName(
  analyzedSources: ReadonlyMap<string, string>,
  finding: SecurityScanResult,
  fn: FunctionNode
): string | null {
  const source = analyzedSources.get(finding.filePath);
  const atRange = source?.slice(finding.range.startIndex, finding.range.endIndex);
  if (atRange !== undefined && fn.unusedVariables.includes(atRange)) return atRange;
  const prefix = "Unused variable: ";
  if (finding.title.startsWith(prefix)) return finding.title.slice(prefix.length);
  return null;
}

/** Room_Tint category tag for a finding category; null for categories without a tint. */
export function findingCategoryTag(category: FindingCategory): FindingCategoryTag | null {
  if (category === "UNCAUGHT_EXCEPTION") return "uncaught";
  if (category === "UNUSED_VARIABLE") return "unused-var";
  if (category === "LOOSE_EQUALITY") return "loose-eq";
  if (category === "EMPTY_CATCH") return "empty-catch";
  if (category === "VAR_DECLARATION") return "var";
  return null;
}
function findingToEntityType(severity: FindingSeverity, category: FindingCategory): EntityType {
  if (category === "UNUSED_VARIABLE") return "ZOMBIE_VARIABLE";
  if (category === "LOOSE_EQUALITY") return "MIMIC";
  if (category === "EMPTY_CATCH") return "SILENT_WRAITH";
  if (category === "VAR_DECLARATION") return "HOISTED_REVENANT";
  if (severity === "CRITICAL") return "POLTERGEIST_DEMON_BOSS";
  if (severity === "HIGH" || category === "UNCAUGHT_EXCEPTION") return "POLTERGEIST_DEMON";
  if (severity === "MEDIUM") return "ZOMBIE_VARIABLE";
  return "SHADOW_LINT_GHOST";
}
