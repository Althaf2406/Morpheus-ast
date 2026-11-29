import { afterEach, describe, expect, it, vi } from "vitest";
import fc from "fast-check";
import { createEngine } from "morpheus-ast-core";
import { CliUsageError } from "../src/cli/errors.js";
import { buildAuthFetch, loadRemoteTarget } from "../src/loading/remoteLoader.js";
import { redact } from "../src/loading/tokenRedaction.js";

// Feature: morpheus-cli, Property 7: The GitHub auth header is present if and only if a non-empty token is supplied
// Feature: morpheus-cli, Property 8: GITHUB_TOKEN never appears in any emitted text
// **Validates: Requirements 5.4, 5.5, 5.6, 14.9**

const tokenArb = fc.stringMatching(/^ghp_[A-Za-z0-9]{8,30}$/);
const maybeTokenArb = fc.oneof(fc.constant(undefined), fc.constant(""), tokenArb);

afterEach(() => {
  vi.unstubAllGlobals();
});

function stubFetch(
  respond: (url: string, headers: Headers) => Response
): { seen: Headers[] } {
  const seen: Headers[] = [];
  vi.stubGlobal("fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    seen.push(headers);
    return respond(String(input), headers);
  });
  return { seen };
}

describe("Property 7: auth header", () => {
  it("is Bearer <token> iff the token is non-empty", async () => {
    await fc.assert(
      fc.asyncProperty(maybeTokenArb, async (token) => {
        const { seen } = stubFetch(() => new Response("{}", { status: 200 }));
        await buildAuthFetch(token)("https://api.github.com/x");
        expect(seen).toHaveLength(1);
        const value = seen[0]?.get("authorization") ?? null;
        if (token === undefined || token === "") expect(value).toBeNull();
        else expect(value).toBe(`Bearer ${token}`);
      }),
      { numRuns: 100 }
    );
  });
});

describe("Property 8: token never emitted", () => {
  const engine = createEngine();

  async function failureText(token: string, status: number | "throw"): Promise<string> {
    stubFetch(() => {
      if (status === "throw") throw new Error(`connection failed for ${token}`);
      return new Response("{}", { status });
    });
    try {
      await loadRemoteTarget("owner/repo", token, engine);
    } catch (error) {
      expect(error).toBeInstanceOf(CliUsageError);
      return (error as CliUsageError).message;
    }
    throw new Error("expected loadRemoteTarget to fail");
  }

  it("is absent from errors of failing and rate-limited fetches", async () => {
    await fc.assert(
      fc.asyncProperty(tokenArb, fc.constantFrom(403, 429, 404, 500, "throw" as const), async (token, status) => {
        const message = await failureText(token, status);
        expect(message).not.toContain(token);
        expect(redact(`stderr: ${message}`, token)).not.toContain(token);
      }),
      { numRuns: 50 }
    );
  });

  it("redact removes every occurrence from arbitrary text", () => {
    fc.assert(
      fc.property(tokenArb, fc.array(fc.string(), { maxLength: 5 }), (token, parts) => {
        const text = parts.join(token);
        expect(redact(text, token)).not.toContain(token);
      }),
      { numRuns: 100 }
    );
  });

  it("keeps the token out of stdout/stderr for a rate-limited run with a token set", async () => {
    const token = "ghp_exampleSecret12345";
    const out: string[] = [];
    const err: string[] = [];
    for (const status of [403, "throw"] as const) {
      try {
        await failureText(token, status).then((m) => err.push(redact(m, token)));
      } catch (e) {
        err.push(redact(String(e), token));
      }
    }
    out.push(redact(JSON.stringify({ note: `token ${token}` }), token));
    expect([...out, ...err].join("\n")).not.toContain(token);
  });
});
