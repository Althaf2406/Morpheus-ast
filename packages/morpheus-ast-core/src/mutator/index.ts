/**
 * mutator/index.ts
 *
 * Surgical Line-Range AST Splice & Rollback engine.
 *
 * Governance (.kiro/steering/ast-surgical-splice.md):
 *   - All mutations use precise [startIndex, endIndex) offset-range splices.
 *   - Splices are applied in DESCENDING startIndex order to avoid offset drift.
 *   - Overlapping ranges throw SpliceConflictError before any mutation.
 *   - Every mutation stores a RollbackRecord for byte-perfect reversal.
 */

import type {
  MutationRequest,
  MutationResult,
  RollbackRecord,
  SpliceRange,
} from "../contracts.js";
import {
  MutationError,
  SpliceConflictError,
  applySorted,
  newMutationId,
  prepareBatch,
  restoreSegments,
  splitsSurrogatePair,
} from "./spliceBatch.js";

// Forwarding re-exports keep the public import paths stable.
export { MutationError, SpliceConflictError, restoreSegments, splitsSurrogatePair };

// ─────────────────────────────────────────────────────────────────────────────
// SurgicalMutator
// ─────────────────────────────────────────────────────────────────────────────

export class SurgicalMutator {
  /** Applies a single-file batch of non-overlapping splices and writes the result. */
  async apply(request: MutationRequest): Promise<MutationResult> {
    const startMs = Date.now();

    if (request.splices.length === 0) {
      throw new MutationError("MutationRequest contains zero splices.");
    }

    const filePaths = new Set(request.splices.map((s) => s.filePath));
    if (filePaths.size > 1) {
      throw new MutationError(
        `A single MutationRequest batch must target exactly one file. ` +
          `Got ${filePaths.size} distinct paths: ${[...filePaths].join(", ")}`
      );
    }

    const filePath = request.splices[0]!.filePath;
    // Lazy import keeps the in-memory path usable in a browser bundle.
    const { readFile, writeFile } = await import("fs/promises");
    const original = await readFile(filePath, "utf-8");

    const sorted = prepareBatch(original, request.splices);
    const { mutated, segments } = applySorted(original, sorted);

    await writeFile(filePath, mutated, "utf-8");

    const mutationId = newMutationId("mutation");
    return {
      mutationId,
      filePath,
      splicesApplied: sorted.length,
      mutatedSource: mutated,
      rollbackRecord: {
        mutationId,
        filePath,
        originalSegments: segments,
        appliedAt: Date.now(),
      },
      durationMs: Date.now() - startMs,
    };
  }

  /** Restores the file to its pre-mutation content using the rollback record. */
  async rollback(record: RollbackRecord): Promise<void> {
    const { readFile, writeFile } = await import("fs/promises");
    const current = await readFile(record.filePath, "utf-8");
    await writeFile(record.filePath, restoreSegments(current, record.originalSegments), "utf-8");
  }

  /** In-memory apply, used by PBT (no file I/O). */
  applyToString(
    source: string,
    splices: readonly SpliceRange[]
  ): { mutated: string; rollbackRecord: RollbackRecord } {
    if (splices.length === 0) {
      throw new MutationError("Cannot apply zero splices.");
    }
    const sorted = prepareBatch(source, splices);
    const { mutated, segments } = applySorted(source, sorted);
    const mutationId = newMutationId("pbt");
    return {
      mutated,
      rollbackRecord: {
        mutationId,
        filePath: splices[0]!.filePath,
        originalSegments: segments,
        appliedAt: Date.now(),
      },
    };
  }

  /** In-memory rollback, used by PBT (no file I/O). */
  rollbackString(mutated: string, record: RollbackRecord): string {
    return restoreSegments(mutated, record.originalSegments);
  }
}
