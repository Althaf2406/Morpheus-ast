/**
 * topology/fsDetection.ts
 *
 * Finds which local names in a file are bound to the fs / fs/promises modules or to
 * individual fs functions.
 */
import * as ts from "typescript";
import type { FileExceptionContext } from "./exceptions.js";

export const FS_MODULES: ReadonlySet<string> = new Set(["fs", "node:fs", "fs/promises", "node:fs/promises"]);
export const DEFAULT_FS_RECEIVERS: readonly string[] = ["fs", "fsp", "fsPromises"];
export const FS_METHODS: ReadonlySet<string> = new Set([
  "readFile", "writeFile", "appendFile", "readdir", "mkdir", "mkdtemp", "unlink", "rm", "rmdir",
  "stat", "lstat", "copyFile", "cp", "rename", "access", "open", "opendir", "readlink", "symlink",
  "link", "truncate", "realpath", "chmod", "chown", "utimes",
  "readFileSync", "writeFileSync", "appendFileSync", "readdirSync", "mkdirSync", "mkdtempSync",
  "unlinkSync", "rmSync", "rmdirSync", "statSync", "lstatSync", "copyFileSync", "cpSync",
  "renameSync", "accessSync", "openSync", "opendirSync", "readlinkSync", "symlinkSync",
  "linkSync", "truncateSync", "realpathSync", "chmodSync", "chownSync", "utimesSync",
]);

export function isFsModuleText(node: ts.Expression | undefined): boolean {
  return node !== undefined && ts.isStringLiteralLike(node) && FS_MODULES.has(node.text);
}

export function requiredModule(init: ts.Expression | undefined): boolean {
  return (
    init !== undefined &&
    ts.isCallExpression(init) &&
    ts.isIdentifier(init.expression) &&
    init.expression.text === "require" &&
    isFsModuleText(init.arguments[0])
  );
}

export function buildFileContext(
  sourceFile: ts.SourceFile,
  localFunctionNames: ReadonlySet<string>
): FileExceptionContext {
  const fsReceivers = new Set<string>(DEFAULT_FS_RECEIVERS);
  const fsFunctions = new Set<string>();
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node) && isFsModuleText(node.moduleSpecifier)) {
      const clause = node.importClause;
      if (clause?.name !== undefined) fsReceivers.add(clause.name.text);
      const bindings = clause?.namedBindings;
      if (bindings !== undefined && ts.isNamespaceImport(bindings)) fsReceivers.add(bindings.name.text);
      if (bindings !== undefined && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          const imported = (element.propertyName ?? element.name).text;
          if (imported === "promises") fsReceivers.add(element.name.text);
          else if (FS_METHODS.has(imported)) fsFunctions.add(element.name.text);
        }
      }
    }
    if (ts.isVariableDeclaration(node) && requiredModule(node.initializer)) {
      if (ts.isIdentifier(node.name)) fsReceivers.add(node.name.text);
      else if (ts.isObjectBindingPattern(node.name)) {
        for (const element of node.name.elements) {
          if (!ts.isIdentifier(element.name)) continue;
          const imported = element.propertyName !== undefined && ts.isIdentifier(element.propertyName)
            ? element.propertyName.text
            : element.name.text;
          if (imported === "promises") fsReceivers.add(element.name.text);
          else if (FS_METHODS.has(imported)) fsFunctions.add(element.name.text);
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return { fsReceivers, fsFunctions, localFunctionNames };
}
