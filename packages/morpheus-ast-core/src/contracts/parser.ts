/** A single source file location span. */
export interface SourceRange {
  readonly filePath: string;
  readonly startLine: number;
  readonly startColumn: number;
  readonly endLine: number;
  readonly endColumn: number;
  readonly startIndex: number;
  readonly endIndex: number;
}

/** A parsed source file ready for topology analysis. */
export interface ParsedFile {
  readonly filePath: string;
  readonly language: "typescript" | "javascript";
  readonly sourceText: string;
  /** Total number of AST nodes in this file. */
  readonly nodeCount: number;
  /** Whether the parse produced any errors. */
  readonly hasErrors: boolean;
  /** Error messages if hasErrors is true. */
  readonly errors: readonly string[];
}

/** A source file supplied as text, so no file system is needed (e.g. in a browser). */
export interface VirtualFile {
  readonly filePath: string;
  readonly sourceText: string;
}

/** Input to the parser engine. */
export interface ParseRequest {
  /** Absolute file paths to parse from disk. May be empty. */
  readonly filePaths: readonly string[];
  /** In-memory files to parse in addition to `filePaths`. */
  readonly virtualFiles?: readonly VirtualFile[];
  /** If true, include full source text in ParsedFile. Default false. */
  readonly includeSourceText?: boolean;
}

/** A ready-made repository both apps can load with no upload and no login. */
export interface SampleRepository {
  readonly label: string;
  readonly description: string;
  readonly files: readonly VirtualFile[];
}

/** Output of the parser engine. */
export interface ParseResult {
  readonly files: readonly ParsedFile[];
  readonly durationMs: number;
}

/** Returns the pre-loaded sample repository (needs no file system, login or upload). */
export type GetSampleRepository = () => SampleRepository;
