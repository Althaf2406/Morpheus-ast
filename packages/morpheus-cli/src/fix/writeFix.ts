import type { MorpheusASTEngine } from "morpheus-ast-core";
import type { FileFix } from "./planAll.js";

/** The only file-system operations `writeFixes` uses; tests inject failing versions. */
export interface WriteFs {
  readonly readFile: (path: string) => Promise<string>;
  readonly writeFile: (path: string, data: string) => Promise<void>;
  /** Maps a scan-time file path to a path on disk. Defaults to identity. */
  readonly resolvePath?: (filePath: string) => string;
}

export interface WrittenFile {
  readonly filePath: string;
  readonly before: string;
  readonly after: string;
}

export interface WriteOutcome {
  readonly written: readonly WrittenFile[];
  readonly skippedStale: readonly string[];
  /** Files whose original content was restored after a failure. */
  readonly restored: readonly string[];
  /** Files whose own restore failed. */
  readonly restoreFailures: readonly { filePath: string; message: string }[];
  readonly failure: { filePath: string; message: string } | null;
  /** 0 on success, 2 on any failure. */
  readonly exitCode: 0 | 2;
}

interface Pending {
  readonly filePath: string;
  readonly original: string;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * Applies each file's plan as one batch, in path order. A file changed since
 * the scan is skipped. Any read, apply or write failure restores every file
 * already written (and the failing file if its write was attempted), then
 * stops with exit code 2.
 */
export async function writeFixes(
  fixes: readonly FileFix[],
  sourceByPath: ReadonlyMap<string, string>,
  engine: MorpheusASTEngine,
  fs: WriteFs
): Promise<WriteOutcome> {
  const resolve = fs.resolvePath ?? ((p: string) => p);
  const ordered = [...fixes].sort((a, b) => (a.filePath < b.filePath ? -1 : a.filePath > b.filePath ? 1 : 0));
  const written: WrittenFile[] = [];
  const touched: Pending[] = [];
  const skippedStale: string[] = [];
  let failure: WriteOutcome["failure"] = null;

  for (const fix of ordered) {
    const scanned = sourceByPath.get(fix.filePath);
    if (scanned === undefined) continue;
    let writeAttempted = false;
    let current = scanned;
    try {
      current = await fs.readFile(resolve(fix.filePath));
      if ((await engine.fingerprintText(current)) !== (await engine.fingerprintText(scanned))) {
        skippedStale.push(fix.filePath);
        continue;
      }
      const { mutatedSource } = engine.applyMutationToText(current, fix.plan.splices);
      writeAttempted = true;
      await fs.writeFile(resolve(fix.filePath), mutatedSource);
      touched.push({ filePath: fix.filePath, original: current });
      written.push({
        filePath: fix.filePath,
        before: await engine.fingerprintText(current),
        after: await engine.fingerprintText(mutatedSource),
      });
    } catch (error) {
      if (writeAttempted) touched.push({ filePath: fix.filePath, original: current });
      failure = { filePath: fix.filePath, message: messageOf(error) };
      break;
    }
  }

  const restored: string[] = [];
  const restoreFailures: { filePath: string; message: string }[] = [];
  if (failure !== null) {
    for (const item of [...touched].reverse()) {
      try {
        await fs.writeFile(resolve(item.filePath), item.original);
        restored.push(item.filePath);
      } catch (error) {
        restoreFailures.push({ filePath: item.filePath, message: messageOf(error) });
      }
    }
  }
  return {
    written: failure === null ? written : [],
    skippedStale,
    restored,
    restoreFailures,
    failure,
    exitCode: failure === null ? 0 : 2,
  };
}
