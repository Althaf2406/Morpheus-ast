# Bundle Sizes: First Impression Resilience

After sizes (task 11.5) come from fresh `pnpm --filter ./apps/<app> run build` runs with the same gzip method. Entry chunk plus static imports is now the entry chunk plus the `modulepreload` links in `dist/index.html`. Delta compares to the closest Before chunk; "new" chunks come from splitting the old entry and `adapter` chunks.

Method: `pnpm --filter <app> run build` on unmodified code, then `gzip -c <file> | wc -c` for every file in `dist/assets/`. KB = bytes / 1000, rounded to 0.01. Bytes are listed so task 11.5 can use the same method.

Entry chunk plus static imports: `dist/index.html` has one `<script type="module">` and no `modulepreload` links. The entry chunk loads `adapter-*.js` through a dynamic `import()`, so the entry has no static chunk imports. The total is therefore the entry chunk alone.

## Infra_App (`apps/infrashield-chaos`)

### Before

| Chunk | Raw bytes | Gzip bytes | Gzip KB |
| --- | ---: | ---: | ---: |
| `adapter-BjI-SsIF.js` | 3,506,843 | 1,001,296 | 1001.30 |
| `index-DwqDeukI.js` (entry) | 700,943 | 189,205 | 189.21 |
| `bedrock-advisor-BKkno6s1.js` | 153,853 | 48,508 | 48.51 |
| `index-CZV10Fh7.css` | 1,142 | 572 | 0.57 |

Entry chunk + static imports (gzip): 189,205 bytes (189.21 KB)

### After

| Chunk | Raw bytes | Gzip bytes | Gzip KB | Delta gzip KB |
| --- | ---: | ---: | ---: | ---: |
| `typescript-YarDkbqG.js` (modulepreload) | 3,423,776 | 975,901 | 975.90 | new (adapter before: 1001.30) |
| `three-Dm24_A4s.js` | 492,670 | 122,716 | 122.72 | new |
| `engine-glue-CL9qipM3.js` (modulepreload) | 221,103 | 70,109 | 70.11 | new |
| `react-vendor-w2yX2zTA.js` (modulepreload) | 142,258 | 45,561 | 45.56 | new |
| `index-8k0Oi-B_.js` (entry) | 62,440 | 19,534 | 19.53 | -169.68 |
| `CyberCityScene-DlljNanO.js` | 13,495 | 5,542 | 5.54 | new |
| `adapter-CDSR64Wq.js` | 11,025 | 3,599 | 3.60 | -997.70 |
| `index-CoVeV_2-.css` | 1,469 | 703 | 0.70 | +0.13 |
| `bedrock-advisor-BKkno6s1.js` | removed | removed | removed | -48.51 |

Entry chunk + static imports (gzip), after: entry 19,534 + react-vendor 45,561 + typescript 975,901 + engine-glue 70,109 = 1,111,105 bytes (1111.11 KB). Before: 189,205 bytes (189.21 KB). Delta: +921,900 bytes (+921.90 KB).

Sum of all JS and CSS chunks (gzip): before 1,239,581 bytes, after 1,243,665 bytes (+4,084 bytes, +4.08 KB).

Why the entry total grew: the entry chunk itself shrank by 169.68 KB, but `index.html` now modulepreloads `typescript`, `engine-glue` and `react-vendor`. Before, the 1001.30 KB `adapter` chunk (TypeScript compiler, glue and bedrock advisor) was loaded through a dynamic `import()` and was not counted in the entry total. The same code (975.90 KB `typescript` plus 70.11 KB `engine-glue`) is now in the preload set, so the first-load count rises while total bytes stay almost equal (+4.08 KB). `typescript` is a separate chunk with a content hash that only changes when the compiler dependency changes, so it stays cached across app releases. Only the 19.53 KB entry and the small chunks change per deploy. `three` (122.72 KB) and `CyberCityScene` (5.54 KB) are not preloaded.

## Necro_App (`apps/necro-compiler-game`)

### Before

| Chunk | Raw bytes | Gzip bytes | Gzip KB |
| --- | ---: | ---: | ---: |
| `adapter-BUwCs8F9.js` | 3,506,218 | 1,001,346 | 1001.35 |
| `index-wdizrpL3.js` (entry) | 728,933 | 198,230 | 198.23 |
| `bedrock-advisor-CJL1cg2K.js` | 153,853 | 48,508 | 48.51 |
| `index-DWhLkyCy.css` | 11,008 | 2,913 | 2.91 |
| `cinzel-latin-600-normal-Dd5YO2UX.woff2` | 15,204 | 15,266 | 15.27 |
| `cinzel-latin-600-normal-CH_LB4su.woff` | 17,504 | 17,503 | 17.50 |
| `cinzel-latin-ext-600-normal-BEFdM_VE.woff2` | 8,352 | 8,418 | 8.42 |
| `cinzel-latin-ext-600-normal-BY9Mq9iK.woff` | 9,780 | 9,775 | 9.78 |

Entry chunk + static imports (gzip): 198,230 bytes (198.23 KB)

### After

| Chunk | Raw bytes | Gzip bytes | Gzip KB | Delta gzip KB |
| --- | ---: | ---: | ---: | ---: |
| `typescript-YarDkbqG.js` (modulepreload) | 3,423,776 | 975,901 | 975.90 | new (adapter before: 1001.35) |
| `three-BzJXL2Ej.js` | 518,770 | 129,007 | 129.01 | new |
| `engine-glue-CL9qipM3.js` (modulepreload) | 221,103 | 70,109 | 70.11 | new |
| `react-vendor-w2yX2zTA.js` (modulepreload) | 142,258 | 45,561 | 45.56 | new |
| `index-yPIN36sm.js` (entry) | 47,954 | 15,861 | 15.86 | -182.37 |
| `DungeonScene-DEUu2jla.js` | 29,583 | 11,521 | 11.52 | new |
| `adapter-BUAG8gnD.js` | 10,431 | 3,738 | 3.74 | -997.61 |
| `index-5iKHgG5Q.css` | 11,522 | 3,061 | 3.06 | +0.15 |
| `cinzel-latin-600-normal-Dd5YO2UX.woff2` | 15,204 | 15,266 | 15.27 | 0.00 |
| `cinzel-latin-600-normal-CH_LB4su.woff` | 17,504 | 17,503 | 17.50 | 0.00 |
| `cinzel-latin-ext-600-normal-BEFdM_VE.woff2` | 8,352 | 8,418 | 8.42 | 0.00 |
| `cinzel-latin-ext-600-normal-BY9Mq9iK.woff` | 9,780 | 9,775 | 9.78 | 0.00 |
| `bedrock-advisor-CJL1cg2K.js` | removed | removed | removed | -48.51 |

Entry chunk + static imports (gzip), after: entry 15,861 + react-vendor 45,561 + typescript 975,901 + engine-glue 70,109 = 1,107,432 bytes (1107.43 KB). Before: 198,230 bytes (198.23 KB). Delta: +909,202 bytes (+909.20 KB).

Sum of all chunks (gzip, fonts included): before 1,301,959 bytes, after 1,305,721 bytes (+3,762 bytes, +3.76 KB).

Why the entry total grew: same cause as Infra_App. The entry chunk shrank by 182.37 KB, but the preloaded `typescript` and `engine-glue` chunks (1046.01 KB together) were previously inside the dynamically imported `adapter` chunk and were not counted. Total bytes are nearly unchanged. The `typescript` chunk is shared by both apps (same hash, `YarDkbqG`), is long-cacheable, and does not change with app code. `three` (129.01 KB) and `DungeonScene` (11.52 KB) are not preloaded.
