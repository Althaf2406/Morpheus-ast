import { readdir, readFile, stat } from "node:fs/promises";
import { basename, join } from "node:path";
import type {
  CandidateFile,
  LoadResult,
  MorpheusASTEngine,
  SkippedFile,
  VirtualFile,
} from "morpheus-ast-core";
import { CliUsageError } from "../cli/errors.js";

export const DEFAULT_MAX_FILES = 60;

const EXTENSIONS: readonly string[] = [".ts", ".tsx", ".js", ".jsx"];

function hasCandidateExtension(name: string): boolean {
  return EXTENSIONS.some((ext) => name.endsWith(ext));
}

function codePointCompare(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isErrnoError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function rootError(root: string, error: unknown): CliUsageError {
  if (isErrnoError(error) && error.code === "ENOENT") {
    return new CliUsageError(`Path does not exist: ${root}`);
  }
  if (isErrnoError(error) && (error.code === "EACCES" || error.code === "EPERM")) {
    return new CliUsageError(`Cannot read path (permission denied): ${root}`);
  }
  const reason = error instanceof Error ? error.message : String(error);
  return new CliUsageError(`Cannot read path: ${root} (${reason})`);
}

async function walk(dir: string, prefix: string, out: CandidateFile[]): Promise<void> {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const relative = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      await walk(join(dir, entry.name), relative, out);
    } else if (entry.isFile() && hasCandidateExtension(entry.name)) {
      out.push({ path: relative, content: await readFile(join(dir, entry.name), "utf8") });
    }
  }
}

async function collectCandidates(root: string): Promise<CandidateFile[]> {
  const out: CandidateFile[] = [];
  try {
    const info = await stat(root);
    if (info.isDirectory()) {
      await walk(root, "", out);
    } else if (hasCandidateExtension(root)) {
      out.push({ path: basename(root), content: await readFile(root, "utf8") });
    }
  } catch (error) {
    throw rootError(root, error);
  }
  return out;
}

function toLoadResult(files: readonly VirtualFile[], skipped: readonly SkippedFile[]): LoadResult {
  const sorted = [...skipped].sort(
    (a, b) => codePointCompare(a.path, b.path) || codePointCompare(a.reason, b.reason),
  );
  const totalBytes = files.reduce((sum, f) => sum + Buffer.byteLength(f.sourceText, "utf8"), 0);
  return {
    files,
    skipped: sorted,
    summary: { loadedCount: files.length, totalBytes, skippedCount: sorted.length },
  };
}

/**
 * Re-applies the file-count cap at `maxFiles`. The core loader always caps at
 * 60, so a smaller limit moves the tail of `files` to "limit exceeded", and a
 * larger limit restores "limit exceeded" files (in path order) from `sources`.
 */
export function applyFileLimit(
  loaded: LoadResult,
  maxFiles: number,
  sources: ReadonlyMap<string, string>,
): LoadResult {
  if (loaded.files.length > maxFiles) {
    const dropped: SkippedFile[] = loaded.files
      .slice(maxFiles)
      .map((f) => ({ path: f.filePath, reason: "limit exceeded" }));
    return toLoadResult(loaded.files.slice(0, maxFiles), [...loaded.skipped, ...dropped]);
  }
  const excess = loaded.skipped
    .filter((s) => s.reason === "limit exceeded" && sources.has(s.path))
    .sort((a, b) => codePointCompare(a.path, b.path))
    .slice(0, maxFiles - loaded.files.length);
  if (excess.length === 0) {
    return loaded;
  }
  const restored = new Set(excess.map((s) => s.path));
  const restoredFiles: VirtualFile[] = excess.map((s) => ({
    filePath: s.path,
    sourceText: sources.get(s.path) ?? "",
  }));
  const remaining = loaded.skipped.filter(
    (s) => !(s.reason === "limit exceeded" && restored.has(s.path)),
  );
  return toLoadResult([...loaded.files, ...restoredFiles], remaining);
}

/** Walks `root`, hands every candidate to the engine's loader, then applies `maxFiles`. */
export async function loadLocalTarget(
  root: string,
  engine: MorpheusASTEngine,
  maxFiles: number = DEFAULT_MAX_FILES,
): Promise<LoadResult> {
  const candidates = await collectCandidates(root);
  const loaded = engine.loadCode(candidates);
  const sources = new Map(candidates.map((c) => [c.path, c.content]));
  const limited =
    maxFiles === DEFAULT_MAX_FILES ? loaded : applyFileLimit(loaded, maxFiles, sources);
  if (limited.files.length === 0) {
    throw new CliUsageError(`No analyzable files found in: ${root}`);
  }
  return limited;
}
