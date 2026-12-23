import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

const outfile = path.resolve(process.cwd(), 'public/widget.js');
const BUDGET_BYTES = 15 * 1024;

await build({
  entryPoints: [path.resolve(process.cwd(), 'widget/src/index.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  outfile,
  legalComments: 'none',
});

const raw = readFileSync(outfile);
const gzipped = gzipSync(raw);

console.log(
  `widget.js built: ${raw.length} bytes raw, ${gzipped.length} bytes gzipped (budget: ${BUDGET_BYTES} bytes)`,
);

if (gzipped.length > BUDGET_BYTES) {
  console.error(
    `ERROR: widget.js gzipped size (${gzipped.length}) exceeds budget (${BUDGET_BYTES})!`,
  );
  process.exit(1);
}
