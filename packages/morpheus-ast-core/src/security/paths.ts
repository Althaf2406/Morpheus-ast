/**
 * security/paths.ts
 *
 * Path comparison between scanner reports and parsed files.
 */

/**
 * Lower-cases nothing and keeps the repo-relative part: unifies separators, drops a leading
 * "./" or "/", and drops a SonarQube "projectKey:" prefix (a single letter before the colon
 * is a Windows drive, not a project key).
 */
export function normalizePath(raw: string): string {
  let p = raw.split("\\").join("/");
  const colon = p.lastIndexOf(":");
  if (colon > 1) p = p.slice(colon + 1);
  while (p.startsWith("./")) p = p.slice(2);
  while (p.startsWith("/")) p = p.slice(1);
  return p;
}

export function samePath(a: string, b: string): boolean {
  const x = normalizePath(a);
  const y = normalizePath(b);
  if (x.length === 0 || y.length === 0) return false;
  return x === y || x.endsWith(`/${y}`) || y.endsWith(`/${x}`);
}
