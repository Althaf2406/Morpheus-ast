/**
 * security/category.ts
 *
 * Maps scanner-specific report data to FindingCategory.
 */

import type { FindingCategory } from "../contracts.js";

export function sonarCategory(type: string, rule: string): FindingCategory {
  if (type === "VULNERABILITY") return "VULNERABILITY";
  const r = rule.toLowerCase();
  if (r.includes("s2068") || r.includes("secret") || r.includes("password")) return "SECRET_LEAK";
  return "CODE_SMELL";
}

export function awsCategory(types: readonly unknown[]): FindingCategory {
  const joined = types.filter((t): t is string => typeof t === "string").join(",").toLowerCase();
  if (joined.includes("auth")) return "AUTH_BYPASS";
  if (joined.includes("inject")) return "INJECTION";
  if (joined.includes("secret") || joined.includes("credential")) return "SECRET_LEAK";
  return "VULNERABILITY";
}

export function aikidoCategory(name: string): FindingCategory {
  const n = name.toLowerCase();
  if (n.includes("injection") || n.includes("sql") || n.includes("xss")) return "INJECTION";
  if (n.includes("auth") || n.includes("bypass")) return "AUTH_BYPASS";
  if (n.includes("secret") || n.includes("credential")) return "SECRET_LEAK";
  if (n.includes("prototype") || n.includes("pollution")) return "PROTOTYPE_POLLUTION";
  return "VULNERABILITY";
}
