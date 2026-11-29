import type { LoadResult } from "./loader.js";

/** A parsed `owner/name` repository reference. */
export interface RepositoryRef {
  readonly owner: string;
  readonly name: string;
}

/** A repository fetch failure, returned as a value instead of thrown. */
export interface GitHubFetchError {
  readonly kind: "format" | "rate-limit" | "not-found" | "network";
  readonly message: string;
}

/**
 * Fetches a public GitHub repository's eligible files anonymously (no token) using an injected
 * `fetch`. Never throws for expected failures; they are returned as `{ ok: false }`.
 */
export type FetchGitHubRepository = (
  ref: string,
  fetchFn: typeof fetch
) => Promise<
  | { readonly ok: true; readonly result: LoadResult }
  | { readonly ok: false; readonly error: GitHubFetchError }
>;

/** Parses `owner/name` or a `https://github.com/owner/name` URL. Returns null when unparseable. */
export type ParseRepositoryRef = (value: string) => RepositoryRef | null;
