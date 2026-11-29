import type { VirtualFile } from "./parser.js";

/** A file offered to the code loader, before eligibility filtering. */
export interface CandidateFile {
  readonly path: string;
  readonly content: string;
}

/** Why a candidate file did not become a loaded file. */
export type SkipReason =
  | "unsupported type"
  | "ignored folder"
  | "empty file"
  | "test file"
  | "file too large"
  | "limit exceeded"
  | "duplicate path"
  | "download failed"
  | "parse error";

/** A candidate file that was not loaded, with the reason. */
export interface SkippedFile {
  readonly path: string;
  readonly reason: SkipReason;
}

/** Counts describing a load result. `totalBytes` is the UTF-8 size of the loaded files. */
export interface LoadSummary {
  readonly loadedCount: number;
  readonly totalBytes: number;
  readonly skippedCount: number;
}

/** Output of the code loader: a bounded, deterministic set of files to analyse. */
export interface LoadResult {
  readonly files: readonly VirtualFile[];
  readonly skipped: readonly SkippedFile[];
  readonly summary: LoadSummary;
}

/** Turns candidate files into a bounded LoadResult. Pure: no file system or network. */
export type LoadCode = (candidates: readonly CandidateFile[]) => LoadResult;
