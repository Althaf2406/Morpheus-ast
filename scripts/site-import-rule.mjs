/**
 * scripts/site-import-rule.mjs
 *
 * Predicate for boundary rule R9 (kept separate so it can be imported without running the checker).
 * A morpheus-ast-core import is allowed only from site/**\/*.test.ts, and only via the bare entry,
 * src/index or src/contracts.
 */

const SITE_TEST_RE = /^site\/(?:.+\/)?[^/]+\.test\.ts$/;
const SITE_ALLOWED_RE =
  /^morpheus-ast-core(\/contracts)?$|\/src\/(index|contracts)(\.js|\.ts)?$/;

/** @param {string} relPath repo-relative, forward-slash path @param {string} spec import specifier */
export function isAllowedSiteCoreImport(relPath, spec) {
  return SITE_TEST_RE.test(relPath) && SITE_ALLOWED_RE.test(spec);
}
