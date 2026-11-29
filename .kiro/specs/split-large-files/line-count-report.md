# Line Count Report: split-large-files

Before counts: `git show HEAD:<path> | wc -l`. After counts: `wc -l` on the working tree.

## Result

- Files originally over 150 lines: 16. Files over 150 lines now: 0.
- Largest non-test source file now: 150 lines (`bedrock-advisor/index.ts`, `remediation/unusedVariable.ts`, `remediation/declarationRemoval.ts`, `infrashield-chaos/src/adapter/session.ts`). Limit is 150, so none exceed it.
- `pnpm run lint:length`: `lint:length OK: every source file is at most 150 lines.` (exit 0)

## Summary

Paths are relative to the package or app `src/` directory.

| Original file | Before | After | New files | Largest new file |
|---|---:|---:|---:|---|
| necro-compiler-game `mock/dungeonLayout.ts` | 220 | 10 | 5 | `dungeonRoomsMinor.ts` (119) |
| infrashield-chaos `layout/forceLayout.ts` | 172 | 98 | 1 | `forceLayoutSeed.ts` (78) |
| core `topology/naming.ts` | 229 | 119 | 1 | `nameResolution.ts` (120) |
| core `topology/exceptions.ts` | 278 | 88 | 3 | `uncaughtResolution.ts` (91) |
| core `remediation/uncaughtException.ts` | 241 | 134 | 2 | `identifiers.ts` (62) |
| core `remediation/unusedVariable.ts` | 302 | 150 | 2 | `declarationRemoval.ts` (150) |
| core `topology/index.ts` | 426 | 125 | 6 | `callEdges.ts` (96) |
| core `blast-radius/fault-injector.ts` | 386 | 116 | 4 | `cascade.ts` (84) |
| core `security/ingestion.ts` | 421 | 148 | 6 | `internalAnalysis.ts` (102) |
| core `mutator/index.ts` | 220 | 112 | 1 | `spliceBatch.ts` (133) |
| core `mutator/diff.ts` | 197 | 126 | 1 | `diffRegions.ts` (81) |
| core `mutator/bugfix-generator.ts` | 300 | 138 | 2 | `bugfixNarrative.ts` (111) |
| core `bedrock-advisor/index.ts` | 326 | 150 | 2 | `validation.ts` (115) |
| core `contracts.ts` (now a barrel) | 689 | 18 | 14 | `externalScanners.ts` (78) |
| infrashield-chaos `adapter.ts` | 652 | 136 | 10 | `session.ts` (150) |
| necro-compiler-game `adapter.ts` | 623 | 131 | 11 | `session.ts` (124) |

## New sibling files

### necro-compiler-game `mock/dungeonLayout.ts` (220 to 10)
`dungeonSpell.ts` 6, `dungeonRooms.ts` 7, `dungeonCorridors.ts` 18, `dungeonRoomsMajor.ts` 79, `dungeonRoomsMinor.ts` 119

### infrashield-chaos `layout/forceLayout.ts` (172 to 98)
`forceLayoutSeed.ts` 78

### core `topology/naming.ts` (229 to 119)
`nameResolution.ts` 120

### core `topology/exceptions.ts` (278 to 88)
`riskyApis.ts` 54, `fsDetection.ts` 73, `uncaughtResolution.ts` 91

### core `remediation/uncaughtException.ts` (241 to 134)
`textLayout.ts` 61, `identifiers.ts` 62

### core `remediation/unusedVariable.ts` (302 to 150)
`catchBindingRemoval.ts` 38, `declarationRemoval.ts` 150

### core `topology/index.ts` (426 to 125)
`sourceRange.ts` 20, `unusedVariables.ts` 38, `complexity.ts` 41, `cycles.ts` 46, `extractFunctions.ts` 59, `callEdges.ts` 96

### core `blast-radius/fault-injector.ts` (386 to 116)
`graph.ts` 55, `taint.ts` 79, `centrality.ts` 81, `cascade.ts` 84

### core `security/ingestion.ts` (421 to 148)
`paths.ts` 26, `untrustedReaders.ts` 29, `category.ts` 31, `severity.ts` 48, `findingId.ts` 76, `internalAnalysis.ts` 102

### core `mutator/index.ts` (220 to 112)
`spliceBatch.ts` 133

### core `mutator/diff.ts` (197 to 126)
`diffRegions.ts` 81

### core `mutator/bugfix-generator.ts` (300 to 138)
`spliceRendering.ts` 77, `bugfixNarrative.ts` 111

### core `bedrock-advisor/index.ts` (326 to 150)
`promptBuilder.ts` 51, `validation.ts` 115

### core `contracts.ts` (689 to 18), new directory `contracts/`
`bedrockAdvisor.ts` 25, `bugfix.ts` 25, `remediation.ts` 18, `github.ts` 28, `engine.ts` 33, `loader.ts` 42, `security.ts` 42, `diff.ts` 55, `parser.ts` 55, `mutator.ts` 58, `blastRadius.ts` 62, `topology.ts` 71, `engineFunctions.ts` 73, `externalScanners.ts` 78

### infrashield-chaos `adapter.ts` (652 to 136), new directory `adapter/`
`errors.ts` 11, `mutation.ts` 22, `inspection.ts` 34, `loadFlow.ts` 39, `queries.ts` 57, `stateSnapshot.ts` 67, `cityLayout.ts` 79, `patching.ts` 79, `types.ts` 98, `session.ts` 150

### necro-compiler-game `adapter.ts` (623 to 131), new directory `adapter/`
`errors.ts` 12, `inspection.ts` 33, `spellPlanning.ts` 33, `loadFlow.ts` 45, `spellHint.ts` 46, `spellCasting.ts` 57, `state.ts` 74, `dungeonLayout.ts` 80, `types.ts` 92, `entities.ts` 100, `session.ts` 124
