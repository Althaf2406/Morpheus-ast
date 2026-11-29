/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import html from "../../index.html?raw";

describe("infrashield-chaos index.html", () => {
  it("has lang, title and viewport", () => {
    expect(html).toMatch(/<html[^>]*\slang="[a-z-]+"/i);
    expect(html).toMatch(/<title>[^<]+<\/title>/);
    expect(html).toMatch(/<meta\s+name="viewport"\s+content="[^"]*width=device-width/);
  });
  it("has a static boot-loading placeholder with inline styles", () => {
    expect(html).toMatch(/<div id="boot-loading"[^>]*style="[^"]+"/);
    expect(html).toContain("Loading topology graph");
  });
  it("has a noscript message with the CLI command", () => {
    const noscript = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";
    expect(noscript).toContain("JavaScript is required");
    expect(noscript).toContain("pnpm morpheus scan owner/repo — see README");
  });
});
