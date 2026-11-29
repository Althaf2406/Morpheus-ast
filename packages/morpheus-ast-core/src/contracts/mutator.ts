/** A single splice operation: replace [startIndex, endIndex) with replacement. */
export interface SpliceRange {
  readonly filePath: string;
  readonly startIndex: number;
  readonly endIndex: number;
  readonly replacement: string;
  /** Human-readable description of what this splice does. */
  readonly description: string;
}

/** Record enabling full rollback of a mutation. */
export interface RollbackRecord {
  readonly mutationId: string;
  readonly filePath: string;
  /**
   * One entry per splice. `startIndex` is an offset in the ORIGINAL source.
   * `replacementLength` is the length of the text that replaced `originalText`,
   * needed to locate the segment in the mutated source when lengths differ.
   */
  readonly originalSegments: readonly {
    startIndex: number;
    originalText: string;
    replacementLength: number;
  }[];
  readonly appliedAt: number;
}

/** Result of applying a surgical mutation. */
export interface MutationResult {
  readonly mutationId: string;
  readonly filePath: string;
  readonly splicesApplied: number;
  /** The full mutated source text. */
  readonly mutatedSource: string;
  readonly rollbackRecord: RollbackRecord;
  readonly durationMs: number;
}

/** Input to the surgical mutator. */
export interface MutationRequest {
  /** All splices in a batch. Must be non-overlapping; applied descending by startIndex. */
  readonly splices: readonly SpliceRange[];
}

/** Result of applying splices to text held in memory (no file I/O). */
export interface TextMutationResult {
  readonly mutatedSource: string;
  readonly rollbackRecord: RollbackRecord;
}

/** Applies a splice batch to a string. Same validation and rollback guarantees as the file path. */
export type ApplyMutationToText = (
  source: string,
  splices: readonly SpliceRange[]
) => TextMutationResult;

/** Restores text mutated by ApplyMutationToText. */
export type RollbackMutationText = (mutatedSource: string, record: RollbackRecord) => string;
