/**
 * sample-repo/index.ts
 *
 * Pre-loaded Sample Service Repository — virtual source fixture.
 *
 * The three sample files are stored as source-text strings rather than
 * compiled TypeScript modules. This keeps them out of the TS compiler's
 * strict-unused-variable/parameter checks while still providing real,
 * syntactically valid TypeScript for the AST parser to analyse at runtime.
 *
 * Both apps load SAMPLE_REPO_SOURCES via contracts.ts ParseRequest to
 * populate their demo view without any login or file upload.
 *
 * Intentional faults embedded in the fixture (exercised by both apps):
 *   - routeRequest (CC ≥ 18)              → high-complexity analysis
 *   - validateUserInput (CC ≥ 16)         → high-complexity analysis
 *   - handleGetUsers: no try/catch        → uncaught exception path
 *   - handleGetConfig: Object.assign      → prototype-pollution taint path
 *   - handleCreateUser: no size check     → extreme-payload fault vector
 *   - UserService → DatabaseClient        → circular dependency detection
 *   - unusedTimeout                       → unused variable detection
 *   - login: password == ""               → loose equality (non-null operand)
 *   - warmUpConnection: empty catch       → empty catch block
 *   - DatabaseClient.query: var attempts  → var declaration
 */

import type { SampleRepository, VirtualFile } from "../contracts.js";
import { API_GATEWAY_SOURCE } from "./apiGatewaySource.js";
import { USER_SERVICE_SOURCE } from "./userServiceSource.js";
import { DATABASE_CLIENT_SOURCE } from "./databaseClientSource.js";

export { API_GATEWAY_SOURCE, USER_SERVICE_SOURCE, DATABASE_CLIENT_SOURCE };


/** Files of the pre-loaded sample, as in-memory sources (no disk, login or upload needed). */
export const SAMPLE_REPO_VIRTUAL_FILES: readonly VirtualFile[] = [
  { filePath: "sample/api-gateway.ts", sourceText: API_GATEWAY_SOURCE },
  { filePath: "sample/user-service.ts", sourceText: USER_SERVICE_SOURCE },
  { filePath: "sample/database-client.ts", sourceText: DATABASE_CLIENT_SOURCE },
];
/** Human-readable label shown in both apps when the demo is active. */
export const SAMPLE_REPO_LABEL = "Sample Service (Pre-loaded Demo)";

/** Description shown in the app UI. */
export const SAMPLE_REPO_DESCRIPTION =
  "A three-file TypeScript HTTP service with intentional " +
  "vulnerabilities, high-complexity functions, circular dependencies, " +
  "and uncaught exception paths — ready to audit or exorcise.";

/** The sample repository, as exposed to both apps through the engine. */
export function getSampleRepository(): SampleRepository {
  return {
    label: SAMPLE_REPO_LABEL,
    description: SAMPLE_REPO_DESCRIPTION,
    files: SAMPLE_REPO_VIRTUAL_FILES,
  };
}

/**
 * Expected properties of the sample, checked by tests/pbt/sample-repo.test.ts.
 * Both apps can use these as a smoke test after loading the sample.
 */
export const SAMPLE_REPO_EXPECTED = {
  minFunctions: 21,
  minEdges: 8,
  minCircularDeps: 1,
  minSecurityFindings: 25,
  minLooseEquality: 1,
  minEmptyCatch: 1,
  minVarDeclaration: 1,
  highComplexityThreshold: 15,
  highComplexityFunctionNames: ["routeRequest", "validateUserInput"],
  uncaughtExceptionFunctions: ["handleGetUsers", "processWebhook"],
  unusedVariables: ["unusedTimeout"],
} as const;