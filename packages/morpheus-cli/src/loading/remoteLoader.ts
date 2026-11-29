import type { LoadResult, MorpheusASTEngine } from "morpheus-ast-core";
import { CliUsageError } from "../cli/errors.js";
import { redact } from "./tokenRedaction.js";

/**
 * Wraps the global fetch. A bearer authorization header is added only when
 * the token is a non-empty string; otherwise requests pass through unchanged.
 */
export function buildAuthFetch(token: string | undefined): typeof fetch {
  if (token === undefined || token === "") {
    return (input, init) => fetch(input, init);
  }
  return (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("authorization", `Bearer ${token}`);
    return fetch(input, { ...init, headers });
  };
}

/** Loads a GitHub repository through the engine, mapping failures to CliUsageError. */
export async function loadRemoteTarget(
  ref: string,
  token: string | undefined,
  engine: MorpheusASTEngine,
  fetchFn: typeof fetch = buildAuthFetch(token)
): Promise<LoadResult> {
  const outcome = await engine.fetchGitHubRepository(ref, fetchFn);
  if (outcome.ok) return outcome.result;
  const { kind, message } = outcome.error;
  const hasToken = token !== undefined && token !== "";
  if (kind === "rate-limit") {
    throw new CliUsageError(
      hasToken
        ? "GitHub rate limit reached."
        : "GitHub unauthenticated rate limit reached. Set GITHUB_TOKEN to raise it."
    );
  }
  throw new CliUsageError(redact(message, token));
}
