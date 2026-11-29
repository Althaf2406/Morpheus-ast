// Composites the two app previews side by side into a 1200x630 PNG (Open Graph image).
// Usage: node scripts/generate-og-image.mjs [previewsDir] [outputPath]
// Env overrides: OG_PREVIEWS_DIR, OG_OUTPUT. Defaults are the real site paths.
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const WIDTH = 1200;
const HEIGHT = 630;
const HALF = WIDTH / 2;
const PREVIEW_FILES = ['infrashield-preview.webp', 'necro-preview.webp'];

export function resolvePaths(argv = process.argv.slice(2), env = process.env) {
  const previewsDir = resolve(
    argv[0] ?? env.OG_PREVIEWS_DIR ?? resolve(here, '../public/previews'),
  );
  const output = resolve(argv[1] ?? env.OG_OUTPUT ?? resolve(here, '../public/og.png'));
  return { previewsDir, output };
}

/**
 * Generates the OG image. Returns the missing preview path if any input is
 * absent (nothing is written in that case), otherwise null.
 */
export async function generateOgImage(previewsDir, output) {
  const inputs = PREVIEW_FILES.map((name) => resolve(previewsDir, name));
  const missing = inputs.find((p) => !existsSync(p));
  if (missing !== undefined) return missing;

  const halves = await Promise.all(
    inputs.map((p) => sharp(p).resize(HALF, HEIGHT, { fit: 'cover' }).png().toBuffer()),
  );

  await sharp({
    create: { width: WIDTH, height: HEIGHT, channels: 3, background: '#000000' },
  })
    .composite(halves.map((input, i) => ({ input, left: i * HALF, top: 0 })))
    .png()
    .toFile(output);
  return null;
}

async function main() {
  const { previewsDir, output } = resolvePaths();
  const missing = await generateOgImage(previewsDir, output);
  if (missing !== null) {
    process.stderr.write(`Missing preview image: ${missing}\n`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((err) => {
    process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
    process.exit(1);
  });
}
