/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import html from "../index.html?raw";

const sources = import.meta.glob<string>(["./**/*.tsx", "!./**/__tests__/**", "!./**/*.test.tsx"], {
  query: "?raw",
  import: "default",
  eager: true,
});

describe("site/index.html Lighthouse basics", () => {
  it("has a lang attribute", () => {
    expect(html).toMatch(/<html[^>]*\slang="[a-z-]+"/i);
  });
  it("has a non-empty title", () => {
    expect(html).toMatch(/<title>[^<]+<\/title>/);
  });
  it("has a meta description", () => {
    expect(html).toMatch(/<meta\s+name="description"\s+content="[^"]+"/);
  });
  it("has a viewport meta", () => {
    expect(html).toMatch(/<meta\s+name="viewport"\s+content="[^"]*width=device-width/);
  });
  it("has a favicon link", () => {
    expect(html).toMatch(/<link\s+rel="icon"[^>]*href="[^"]+"/);
  });
});

describe("site/index.html noscript", () => {
  const noscript = /<noscript>([\s\S]*?)<\/noscript>/.exec(html)?.[1] ?? "";
  it("has a noscript block with a description", () => {
    expect(noscript).toContain("MORPHEUS-AST");
  });
  it("links to both apps and the repository", () => {
    expect(noscript).toContain('href="https://necro-compiler.vercel.app"');
    expect(noscript).toContain('href="https://infrashield-3d.vercel.app"');
    expect(noscript).toMatch(/href="https:\/\/github\.com\/[^"]+"/);
  });
});

describe("site source", () => {
  it("contains exactly one h1 element", () => {
    const files = Object.values(sources);
    expect(files.length).toBeGreaterThan(0);
    const count = files.reduce((n, src) => n + (src.match(/<h1[\s>]/g)?.length ?? 0), 0);
    expect(count).toBe(1);
  });
});
