/// <reference types="vite/client" />
import { describe, expect, it } from "vitest";
import html from "../index.html?raw";
import pkgRaw from "../package.json?raw";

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

const metaContent = (attr: "property" | "name", key: string): string | undefined => {
  const tags = html.match(/<meta\b[^>]*>/g) ?? [];
  for (const tag of tags) {
    const k = new RegExp(`\\b${attr}="${key}"`).exec(tag);
    if (k) return /\bcontent="([^"]*)"/.exec(tag)?.[1];
  }
  return undefined;
};

describe("site/index.html social metadata", () => {
  it("has a title of at most 60 characters", () => {
    const title = /<title>([^<]+)<\/title>/.exec(html)?.[1] ?? "";
    expect(title.length).toBeGreaterThan(0);
    expect(title.length).toBeLessThanOrEqual(60);
  });
  it("declares lang, viewport and description", () => {
    expect(html).toMatch(/<html[^>]*\slang="en"/i);
    expect(metaContent("name", "viewport")).toContain("width=device-width");
    expect(metaContent("name", "description")?.length ?? 0).toBeGreaterThan(0);
  });
  it("has non-empty og:title, og:description and og:type", () => {
    expect(metaContent("property", "og:title")?.length ?? 0).toBeGreaterThan(0);
    expect(metaContent("property", "og:description")?.length ?? 0).toBeGreaterThan(0);
    expect(metaContent("property", "og:type")).toBe("website");
  });
  it("points og:image and twitter:image at og.png with dimensions", () => {
    expect(metaContent("property", "og:image")).toMatch(/og\.png$/);
    expect(metaContent("name", "twitter:image")).toMatch(/og\.png$/);
    expect(metaContent("property", "og:image:width")).toBe("1200");
    expect(metaContent("property", "og:image:height")).toBe("630");
  });
  it("uses the summary_large_image twitter card", () => {
    expect(metaContent("name", "twitter:card")).toBe("summary_large_image");
  });
});

describe("site/package.json OG tooling", () => {
  const pkg = JSON.parse(pkgRaw) as {
    devDependencies?: Record<string, string>;
    scripts?: Record<string, string>;
  };
  it("lists sharp as a devDependency", () => {
    expect(pkg.devDependencies?.sharp).toBeTruthy();
  });
  it("does not invoke the OG script from the build script", () => {
    const build = pkg.scripts?.build ?? "";
    expect(build).not.toMatch(/og:generate|generate-og-image/);
  });
});
